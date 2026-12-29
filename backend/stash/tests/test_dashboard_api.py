"""Tests for GET /api/dashboard/."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType, Tag

pytestmark = pytest.mark.django_db

# A literal path: reverse() at import time would load the URLs before tests turn
# DEBUG off.
URL = "/api/dashboard/"
FIXED_TIME = datetime(2026, 12, 28, 10, 30, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]
MakeCollection = Callable[..., Collection]
MakeItem = Callable[..., Item]


def system_type(name: str) -> ItemType:
    return ItemType.objects.get(name=name, user__isnull=True)


def age(obj: Item | Collection, minutes: int) -> None:
    """Set updated_at `minutes` before a fixed time, so order is certain."""
    type(obj).objects.filter(pk=obj.pk).update(
        updated_at=FIXED_TIME - timedelta(minutes=minutes)
    )


def titles(entries: list[dict]) -> list[str]:
    return [entry["title"] for entry in entries]


def test_stats_count_items_and_collections(
    user: User,
    client_for: ClientFor,
    make_item: MakeItem,
    make_collection: MakeCollection,
) -> None:
    make_item(user, is_favorite=True)
    make_item(user)
    make_item(user)
    make_collection(user, is_favorite=True)
    make_collection(user, name="Plain")

    stats = client_for(user).get(URL).data["stats"]

    assert stats == {
        "total_items": 3,
        "total_collections": 2,
        "favorite_items": 1,
        "favorite_collections": 1,
    }


def test_collections_are_the_6_newest(
    user: User, client_for: ClientFor, make_collection: MakeCollection
) -> None:
    for n in range(8):
        age(make_collection(user, name=f"C{n}"), minutes=n)

    collections = client_for(user).get(URL).data["collections"]

    assert [c["name"] for c in collections] == ["C0", "C1", "C2", "C3", "C4", "C5"]


def test_a_collection_card_has_counts_and_types_most_used_first(
    user: User,
    client_for: ClientFor,
    make_item: MakeItem,
    make_collection: MakeCollection,
) -> None:
    collection = make_collection(user, name="Mixed", description="Odds and ends")
    link = system_type("link")
    for _ in range(2):
        make_item(user, item_type=link, content_type="URL").collections.add(collection)
    make_item(user).collections.add(collection)  # one snippet

    card = client_for(user).get(URL).data["collections"][0]

    assert card == {
        "id": str(collection.id),
        "name": "Mixed",
        "item_count": 3,
        "is_favorite": False,
        "dominant_color": link.color,
        "description": "Odds and ends",
        "item_types": [
            {"name": "link", "icon": "Link", "color": link.color},
            {"name": "snippet", "icon": "Code", "color": "#3b82f6"},
        ],
    }


def test_an_empty_collection_has_no_types(
    user: User, client_for: ClientFor, make_collection: MakeCollection
) -> None:
    make_collection(user, name="Empty")

    card = client_for(user).get(URL).data["collections"][0]

    assert card["item_count"] == 0
    assert card["item_types"] == []
    assert card["dominant_color"] is None


def test_pinned_items_are_all_shown_newest_first(
    user: User, client_for: ClientFor, make_item: MakeItem
) -> None:
    for n in range(12):
        age(make_item(user, title=f"Pinned {n}", is_pinned=True), minutes=n)

    pinned = client_for(user).get(URL).data["pinned_items"]

    assert titles(pinned) == [f"Pinned {n}" for n in range(12)]


def test_recent_items_are_the_10_newest_without_pinned_ones(
    user: User, client_for: ClientFor, make_item: MakeItem
) -> None:
    age(make_item(user, title="Pinned", is_pinned=True), minutes=0)
    for n in range(1, 13):
        age(make_item(user, title=f"Item {n}"), minutes=n)

    recent = client_for(user).get(URL).data["recent_items"]

    assert titles(recent) == [f"Item {n}" for n in range(1, 11)]


def test_an_item_has_the_fields_the_frontend_uses(
    user: User, client_for: ClientFor, make_item: MakeItem
) -> None:
    item = make_item(
        user,
        title="Docs",
        description="Tailwind docs",
        item_type=system_type("link"),
        content_type="URL",
        content="",
        url="https://tailwindcss.com/docs",
        is_favorite=True,
    )
    item.tags.add(
        Tag.objects.create(user=user, name="ui"),
        Tag.objects.create(user=user, name="css"),
        Tag.objects.create(user=user, name="docs"),
    )
    age(item, minutes=0)

    entry = client_for(user).get(URL).data["recent_items"][0]

    assert entry == {
        "id": str(item.id),
        "title": "Docs",
        "description": "Tailwind docs",
        "content": "",
        "url": "https://tailwindcss.com/docs",
        "is_favorite": True,
        "is_pinned": False,
        "item_type": {"name": "link", "icon": "Link", "color": "#10b981"},
        "tags": ["css", "docs", "ui"],  # Tag's ordering is by name
        "updated_at": "2026-12-28T10:30:00Z",
        "file_name": "",
        "file_size": None,
        "expires_at": None,
    }


def test_a_signed_out_request_is_refused(api_client: APIClient) -> None:
    assert api_client.get(URL).status_code == 403


def test_another_users_data_never_appears_or_counts(
    user: User,
    other_user: User,
    client_for: ClientFor,
    make_item: MakeItem,
    make_collection: MakeCollection,
) -> None:
    make_item(other_user, is_pinned=True, is_favorite=True)
    make_item(other_user)
    make_collection(other_user, is_favorite=True)

    data = client_for(user).get(URL).data

    assert set(data["stats"].values()) == {0}
    assert data["collections"] == []
    assert data["pinned_items"] == []
    assert data["recent_items"] == []


def test_an_empty_account_gets_zeros_and_empty_lists(
    user: User, client_for: ClientFor
) -> None:
    response = client_for(user).get(URL)

    assert response.status_code == 200
    assert response.data == {
        "stats": {
            "total_items": 0,
            "total_collections": 0,
            "favorite_items": 0,
            "favorite_collections": 0,
        },
        "collections": [],
        "pinned_items": [],
        "recent_items": [],
    }


def test_the_query_count_does_not_grow_with_data(
    user: User,
    client_for: ClientFor,
    make_item: MakeItem,
    make_collection: MakeCollection,
) -> None:
    def add_data(n: int) -> None:
        collection = make_collection(user, name=f"C{n}")
        for pinned in (True, False):
            item = make_item(user, is_pinned=pinned)
            item.collections.add(collection)
            item.tags.add(Tag.objects.create(user=user, name=f"tag-{n}-{pinned}"))

    client = client_for(user)
    add_data(0)
    with CaptureQueriesContext(connection) as little:
        client.get(URL)

    for n in range(1, 6):
        add_data(n)
    with CaptureQueriesContext(connection) as more:
        client.get(URL)

    assert len(more) == len(little)
