"""Expired uploads: hidden everywhere before the purge, then deleted by it."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from io import StringIO
from typing import Any
from unittest.mock import patch

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.core.management import call_command
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash import services
from stash.models import Collection, Item, ItemCollection, ItemType, StoredFile
from stash.providers import get_file_storage
from stash.providers.postgres import PostgresFileStorage

FIXED_TIME = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]


@pytest.fixture(autouse=True)
def fixed_time() -> Any:
    with patch("django.utils.timezone.now", return_value=FIXED_TIME):
        yield


def system_type(name: str) -> ItemType:
    return ItemType.objects.get(name=name, user__isnull=True)


def upload(owner: User, title: str, type_name: str, expires_at: datetime) -> Item:
    item = Item.objects.create(
        user=owner,
        title=title,
        content_type=Item.ContentType.FILE,
        item_type=system_type(type_name),
        file_name=f"{title}.bin",
        file_size=4,
        expires_at=expires_at,
    )
    get_file_storage().save(item, b"data", "text/plain")
    return item


@pytest.fixture
def stash(
    user: User,
    make_item: Callable[..., Item],
    make_collection: Callable[..., Collection],
) -> dict[str, Any]:
    """A favourite collection holding a snippet, a live file and an expired image.
    The expired one is also a favourite and pinned, so every list could show it."""
    collection = make_collection(user, name="Notes box", is_favorite=True)
    snippet = make_item(user, title="Plain snippet")
    fresh = upload(user, "Fresh notes", "file", FIXED_TIME + timedelta(minutes=30))
    expired = upload(user, "Expired notes", "image", FIXED_TIME - timedelta(minutes=1))
    Item.all_objects.filter(pk=expired.pk).update(is_favorite=True, is_pinned=True)
    for item in (snippet, fresh, expired):
        ItemCollection.objects.create(item=item, collection=collection)
    return {"collection": collection, "fresh": fresh, "expired": expired}


def titles(rows: list[dict[str, Any]]) -> list[str]:
    return sorted(row["title"] for row in rows)


# --- Hidden everywhere ---


def test_managers(stash: dict[str, Any]) -> None:
    assert not Item.objects.filter(pk=stash["expired"].pk).exists()
    assert Item.all_objects.filter(pk=stash["expired"].pk).exists()
    assert Item.objects.filter(pk=stash["fresh"].pk).exists()


def test_expiry_is_exclusive(stash: dict[str, Any]) -> None:
    """An upload expiring at this exact moment is already gone."""
    Item.all_objects.filter(pk=stash["fresh"].pk).update(expires_at=FIXED_TIME)
    assert not Item.objects.filter(pk=stash["fresh"].pk).exists()


def test_item_lists(stash: dict[str, Any], user: User, client_for: ClientFor) -> None:
    client = client_for(user)
    assert client.get("/api/items/", {"type": "image"}).data["results"] == []
    files = client.get("/api/items/", {"type": "file"}).data["results"]
    assert titles(files) == ["Fresh notes"]
    in_box = client.get("/api/items/", {"collection": stash["collection"].pk})
    assert titles(in_box.data["results"]) == ["Fresh notes", "Plain snippet"]


@pytest.mark.parametrize(
    ("method", "suffix"),
    [
        ("get", ""),
        ("patch", ""),
        ("delete", ""),
        ("post", "toggle-favorite/"),
        ("post", "toggle-pin/"),
    ],
)
def test_expired_item_is_404(
    stash: dict[str, Any], user: User, client_for: ClientFor, method: str, suffix: str
) -> None:
    url = f"/api/items/{stash['expired'].pk}/{suffix}"
    response = getattr(client_for(user), method)(url, {}, format="json")
    assert response.status_code == 404
    assert Item.all_objects.filter(pk=stash["expired"].pk).exists()


def test_dashboard(stash: dict[str, Any], user: User, client_for: ClientFor) -> None:
    data = client_for(user).get("/api/dashboard/").data
    assert data["stats"]["total_items"] == 2
    assert data["stats"]["favorite_items"] == 0
    assert data["pinned_items"] == []
    assert titles(data["recent_items"]) == ["Fresh notes", "Plain snippet"]
    assert data["collections"][0]["item_count"] == 2


def test_item_type_counts(
    stash: dict[str, Any], user: User, client_for: ClientFor
) -> None:
    counts = {
        t["name"]: t["count"] for t in client_for(user).get("/api/item-types/").data
    }
    assert counts["image"] == 0
    assert counts["file"] == 1


def type_names(collection: dict[str, Any]) -> list[str]:
    return sorted(t["name"] for t in collection["item_types"])


def test_sidebar_collections(
    stash: dict[str, Any], user: User, client_for: ClientFor
) -> None:
    """A second expired image would make image the box's main colour, if counted."""
    second = upload(user, "Old image", "image", FIXED_TIME - timedelta(minutes=2))
    ItemCollection.objects.create(item=second, collection=stash["collection"])

    box = client_for(user).get("/api/collections/sidebar/").data["favorites"][0]

    assert box["item_count"] == 2
    assert box["dominant_color"] != system_type("image").color


def test_collection_list_and_detail(
    stash: dict[str, Any], user: User, client_for: ClientFor
) -> None:
    client = client_for(user)
    listed = client.get("/api/collections/").data["results"][0]
    detail = client.get(f"/api/collections/{stash['collection'].pk}/").data
    for box in (listed, detail):
        assert box["item_count"] == 2
        assert type_names(box) == ["file", "snippet"]


def test_favorites(stash: dict[str, Any], user: User, client_for: ClientFor) -> None:
    data = client_for(user).get("/api/favorites/").data
    assert data["items"] == []
    assert data["collections"][0]["item_count"] == 2


def test_search(stash: dict[str, Any], user: User, client_for: ClientFor) -> None:
    data = client_for(user).get("/api/search/", {"q": "notes"}).data
    assert titles(data["items"]) == ["Fresh notes"]
    assert data["collections"][0]["item_count"] == 2


def test_item_queries_never_read_file_bytes(
    stash: dict[str, Any], user: User, client_for: ClientFor
) -> None:
    client = client_for(user)
    client.get("/api/items/", {"type": "file"})  # warm the session
    with CaptureQueriesContext(connection) as queries:
        client.get("/api/items/", {"type": "file"})
        client.get(f"/api/items/{stash['fresh'].pk}/")
        client.get("/api/search/", {"q": "notes"})
        client.get("/api/dashboard/")
    assert not any("stash_storedfile" in q["sql"] for q in queries.captured_queries)


# --- Purge ---


def test_purge_deletes_only_expired(stash: dict[str, Any]) -> None:
    assert services.purge_expired_files() == 1
    assert not Item.all_objects.filter(pk=stash["expired"].pk).exists()
    assert not StoredFile.objects.filter(item_id=stash["expired"].pk).exists()
    assert StoredFile.objects.filter(item=stash["fresh"]).exists()
    assert Item.objects.count() == 2
    assert services.purge_expired_files() == 0


def test_purge_command(stash: dict[str, Any]) -> None:
    out = StringIO()
    call_command("purge_expired_files", stdout=out)
    assert out.getvalue() == "Deleted 1 expired upload(s).\n"


# --- Storage ---


def test_factory_returns_postgres_storage() -> None:
    assert isinstance(get_file_storage(), PostgresFileStorage)


@override_settings(FILE_STORAGE="s3")
def test_factory_refuses_unknown_storage() -> None:
    with pytest.raises(ImproperlyConfigured, match="'s3'"):
        get_file_storage()


def test_postgres_storage_round_trip(stash: dict[str, Any]) -> None:
    storage = PostgresFileStorage()
    item = stash["fresh"]
    stored = storage.open(item)
    assert bytes(stored.data) == b"data"
    assert (stored.content_type, stored.size) == ("text/plain", 4)
    storage.delete(item)
    with pytest.raises(StoredFile.DoesNotExist):
        storage.open(item)
    storage.delete(item)  # no file left: nothing to do


def test_deleting_an_item_deletes_its_file(stash: dict[str, Any]) -> None:
    stash["fresh"].delete()
    assert not StoredFile.objects.filter(item_id=stash["fresh"].pk).exists()


def test_stored_file_str(stash: dict[str, Any]) -> None:
    assert str(StoredFile.objects.get(item=stash["fresh"])) == "text/plain, 4 bytes"
