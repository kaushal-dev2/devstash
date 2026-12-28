"""Tests for GET /api/collections/sidebar/ and the DEBUG-only dev sign-in page."""

import importlib
from collections.abc import Callable, Iterator
from datetime import timedelta
from typing import Any

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import clear_url_caches
from django.utils import timezone
from rest_framework.test import APIClient

import config.urls
from accounts.models import User
from stash.models import Collection, Item, ItemType

pytestmark = pytest.mark.django_db

# A literal path: reverse() at import time would load the URLs before tests turn
# DEBUG off.
URL = "/api/collections/sidebar/"
MakeCollection = Callable[..., Collection]
MakeItem = Callable[..., Item]


def system_type(name: str) -> ItemType:
    return ItemType.objects.get(name=name, user__isnull=True)


def make_dated_collections(
    make_collection: MakeCollection, owner: User, count: int, *, is_favorite: bool
) -> list[Collection]:
    """Collections with updated_at one minute apart; the last one is the newest."""
    now = timezone.now()
    collections = []
    for n in range(count):
        collection = make_collection(owner, name=f"C{n}", is_favorite=is_favorite)
        Collection.objects.filter(pk=collection.pk).update(
            updated_at=now - timedelta(minutes=count - n)
        )
        collections.append(collection)
    return collections


def names(entries: list[dict]) -> list[str]:
    return [entry["name"] for entry in entries]


def test_splits_favourites_and_recents_newest_first(
    user: User, client_for: Callable[[User], APIClient], make_collection: MakeCollection
) -> None:
    make_dated_collections(make_collection, user, 2, is_favorite=True)
    make_collection(user, name="Plain", is_favorite=False)

    response = client_for(user).get(URL)

    assert response.status_code == 200
    assert names(response.data["favorites"]) == ["C1", "C0"]
    assert names(response.data["recents"]) == ["Plain"]


def test_limits_to_5_favourites_and_3_recents(
    user: User, client_for: Callable[[User], APIClient], make_collection: MakeCollection
) -> None:
    make_dated_collections(make_collection, user, 7, is_favorite=True)
    Collection.objects.filter(user=user, is_favorite=False).delete()
    for n in range(5):
        make_collection(user, name=f"R{n}")

    response = client_for(user).get(URL)

    assert names(response.data["favorites"]) == ["C6", "C5", "C4", "C3", "C2"]
    assert len(response.data["recents"]) == 3


def test_item_count_and_dominant_colour(
    user: User,
    client_for: Callable[[User], APIClient],
    make_collection: MakeCollection,
    make_item: MakeItem,
) -> None:
    collection = make_collection(user, name="Mixed")
    command = system_type("command")
    for item in [make_item(user, item_type=command) for _ in range(2)]:
        item.collections.add(collection)
    make_item(user).collections.add(collection)  # one snippet
    make_collection(user, name="Empty")

    entries = {e["name"]: e for e in client_for(user).get(URL).data["recents"]}

    assert entries["Mixed"]["item_count"] == 3
    assert entries["Mixed"]["dominant_color"] == command.color
    assert entries["Empty"]["item_count"] == 0
    assert entries["Empty"]["dominant_color"] is None


def test_a_tie_goes_to_the_system_type_order(
    user: User,
    client_for: Callable[[User], APIClient],
    make_collection: MakeCollection,
    make_item: MakeItem,
) -> None:
    collection = make_collection(user, name="Tie")
    make_item(user, item_type=system_type("link")).collections.add(collection)
    make_item(user).collections.add(collection)  # a snippet, which comes first

    entry = client_for(user).get(URL).data["recents"][0]

    assert entry["dominant_color"] == system_type("snippet").color


def test_each_entry_has_the_fields_the_frontend_uses(
    user: User, client_for: Callable[[User], APIClient], make_collection: MakeCollection
) -> None:
    collection = make_collection(user, name="Solo", is_favorite=True)

    entry = client_for(user).get(URL).data["favorites"][0]

    assert entry == {
        "id": str(collection.id),
        "name": "Solo",
        "item_count": 0,
        "is_favorite": True,
        "dominant_color": None,
    }


def test_a_signed_out_request_is_refused(api_client: APIClient) -> None:
    assert api_client.get(URL).status_code == 403


def test_another_users_collections_never_appear(
    user: User,
    other_user: User,
    client_for: Callable[[User], APIClient],
    make_collection: MakeCollection,
) -> None:
    make_collection(other_user, name="Theirs", is_favorite=True)
    make_collection(other_user, name="Also theirs")

    response = client_for(user).get(URL)

    assert response.data == {"favorites": [], "recents": []}


def test_the_query_count_does_not_grow_with_collections(
    user: User,
    client_for: Callable[[User], APIClient],
    make_collection: MakeCollection,
    make_item: MakeItem,
) -> None:
    client = client_for(user)
    make_item(user).collections.add(make_collection(user, is_favorite=True))
    with CaptureQueriesContext(connection) as one_each:
        client.get(URL)

    for n in range(6):
        collection = make_collection(user, name=f"More {n}", is_favorite=n % 2 == 0)
        make_item(user).collections.add(collection)
    with CaptureQueriesContext(connection) as many:
        client.get(URL)

    assert len(many) == len(one_each)


@pytest.fixture
def url_paths(settings: Any) -> Iterator[Callable[[bool], list[str]]]:
    """Reload the root URLs with DEBUG on or off and return their paths."""

    def load(debug: bool) -> list[str]:
        settings.DEBUG = debug
        clear_url_caches()
        urls = importlib.reload(config.urls)
        return [str(pattern.pattern) for pattern in urls.urlpatterns]

    yield load
    load(False)  # back to the URLs the other tests use


def test_the_dev_sign_in_page_is_mounted_only_when_debug_is_on(
    url_paths: Callable[[bool], list[str]],
) -> None:
    assert "api/dev-auth/" in url_paths(True)
    assert "api/dev-auth/" not in url_paths(False)
