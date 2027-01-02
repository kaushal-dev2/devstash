"""The Free plan's limits: creating is refused, nothing else is."""

from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item

ITEMS_URL = "/api/items/"
COLLECTIONS_URL = "/api/collections/"
ITEM = {"type": "note", "title": "One more"}
COLLECTION = {"name": "One more"}
ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]


@pytest.fixture(autouse=True)
def small_limits(settings: Any) -> None:
    """Two of each, so a test doesn't need 50 rows."""
    settings.FREE_ITEM_LIMIT = 2
    settings.FREE_COLLECTION_LIMIT = 2


@pytest.fixture
def full_user(user: User, make_item: MakeItem, make_collection: MakeCollection) -> User:
    """A free user at both limits."""
    for number in range(2):
        make_item(user, title=f"Item {number}")
        make_collection(user, name=f"Collection {number}")
    return user


def set_pro(user: User, days: int) -> None:
    """Pro that ends `days` from now; negative for Pro that has ended."""
    user.pro_until = timezone.now() + timedelta(days=days)
    user.save()


CREATES = pytest.mark.parametrize(
    ("url", "body", "model", "kind"),
    [
        (ITEMS_URL, ITEM, Item, "items"),
        (COLLECTIONS_URL, COLLECTION, Collection, "collections"),
    ],
    ids=["item", "collection"],
)


@CREATES
def test_the_last_free_one_is_allowed(
    full_user: User,
    client_for: ClientFor,
    url: str,
    body: dict,
    model: Any,
    kind: str,
) -> None:
    model.objects.filter(user=full_user).first().delete()

    response = client_for(full_user).post(url, body, format="json")

    assert response.status_code == 201
    assert model.objects.filter(user=full_user).count() == 2


@CREATES
def test_one_more_is_refused_and_nothing_is_saved(
    full_user: User,
    client_for: ClientFor,
    url: str,
    body: dict,
    model: Any,
    kind: str,
) -> None:
    response = client_for(full_user).post(url, body, format="json")

    assert response.status_code == 403
    assert response.json() == {
        "code": "limit_reached",
        "detail": f"You've reached the Free plan's limit of 2 {kind}. "
        "Upgrade to Pro to add more.",
    }
    assert model.objects.filter(user=full_user).count() == 2


@CREATES
def test_pro_goes_past_the_limit(
    full_user: User,
    client_for: ClientFor,
    url: str,
    body: dict,
    model: Any,
    kind: str,
) -> None:
    set_pro(full_user, days=30)

    response = client_for(full_user).post(url, body, format="json")

    assert response.status_code == 201
    assert model.objects.filter(user=full_user).count() == 3


@CREATES
def test_invalid_input_is_a_field_error_even_at_the_limit(
    full_user: User,
    client_for: ClientFor,
    url: str,
    body: dict,
    model: Any,
    kind: str,
) -> None:
    field = "title" if model is Item else "name"

    response = client_for(full_user).post(url, body | {field: ""}, format="json")

    assert response.status_code == 400
    assert field in response.json()


@CREATES
def test_another_users_rows_dont_count(
    full_user: User,
    other_user: User,
    client_for: ClientFor,
    url: str,
    body: dict,
    model: Any,
    kind: str,
) -> None:
    response = client_for(other_user).post(url, body, format="json")

    assert response.status_code == 201


@CREATES
def test_the_check_locks_the_users_row(
    user: User, client_for: ClientFor, url: str, body: dict, model: Any, kind: str
) -> None:
    # Two requests for the last place: the second waits here, then counts again.
    with CaptureQueriesContext(
        connection,
    ) as queries:
        client_for(user).post(url, body, format="json")

    locks = [q["sql"] for q in queries if "FOR NO KEY UPDATE" in q["sql"]]
    assert len(locks) == 1
    assert '"accounts_user"' in locks[0]


def test_when_pro_ends_everything_stays_but_creating_stops(
    full_user: User,
    client_for: ClientFor,
    make_item: MakeItem,
    make_collection: MakeCollection,
) -> None:
    item = make_item(full_user, title="Made with Pro")
    collection = make_collection(full_user, name="Made with Pro")
    set_pro(full_user, days=-1)
    client = client_for(full_user)
    item_url = f"{ITEMS_URL}{item.pk}/"
    collection_url = f"{COLLECTIONS_URL}{collection.pk}/"

    assert client.post(ITEMS_URL, ITEM, format="json").status_code == 403
    assert client.post(COLLECTIONS_URL, COLLECTION, format="json").status_code == 403
    assert Item.objects.filter(user=full_user).count() == 3
    assert Collection.objects.filter(user=full_user).count() == 3

    new_title = client.patch(item_url, {"title": "Edited"}, format="json")
    new_name = client.patch(collection_url, {"name": "Edited"}, format="json")
    assert (new_title.status_code, new_name.status_code) == (200, 200)
    assert client.delete(item_url).status_code == 204
    assert client.delete(collection_url).status_code == 204


def test_uploads_still_work_at_the_limit_and_dont_use_it(
    user: User, client_for: ClientFor, make_item: MakeItem
) -> None:
    make_item(user)
    client = client_for(user)

    def upload() -> int:
        file = SimpleUploadedFile("notes.txt", b"Hello")
        data = {"type": "file", "file": file}
        return client.post("/api/uploads/", data, format="multipart").status_code

    assert upload() == 201  # 1 of 2 used, and it stays 1
    assert client.post(ITEMS_URL, ITEM, format="json").status_code == 201
    assert client.post(ITEMS_URL, ITEM, format="json").status_code == 403
    assert upload() == 201
