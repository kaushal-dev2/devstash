"""Tests for GET /api/items/?type=: one type's items, pinned first, a page at a time."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType, Tag

pytestmark = pytest.mark.django_db

# A literal path: reverse() at import time would load the URLs before tests turn
# DEBUG off.
URL = "/api/items/"
FIXED_TIME = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
PAGE_SIZE = 21
ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]


def system_type(name: str) -> ItemType:
    return ItemType.objects.get(name=name, user__isnull=True)


def age(item: Item, minutes: int) -> None:
    """Set updated_at `minutes` before a fixed time, so order is certain."""
    Item.objects.filter(pk=item.pk).update(
        updated_at=FIXED_TIME - timedelta(minutes=minutes)
    )


def titles(response: Any) -> list[str]:
    return [item["title"] for item in response.data["results"]]


def make_many(make_item: MakeItem, owner: User, count: int) -> None:
    for number in range(count):
        age(make_item(owner, title=f"Snippet {number:02}"), minutes=number)


class TestList:
    def test_lists_the_users_items_of_the_type(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        make_item(user, title="A snippet")
        make_item(user, title="A note", item_type=system_type("note"))

        response = client_for(user).get(URL, {"type": "snippet"})

        assert response.status_code == 200
        assert titles(response) == ["A snippet"]
        assert response.data["count"] == 1
        assert response.data["total_pages"] == 1

    def test_each_item_has_what_a_card_shows(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user, title="Tagged", is_pinned=True)
        item.tags.add(Tag.objects.create(user=user, name="react"))

        entry = client_for(user).get(URL, {"type": "snippet"}).data["results"][0]

        assert set(entry) == {
            "id",
            "title",
            "description",
            "content",
            "url",
            "is_favorite",
            "is_pinned",
            "item_type",
            "tags",
            "updated_at",
        }
        assert entry["item_type"] == {
            "name": "snippet",
            "icon": "Code",
            "color": "#3b82f6",
        }
        assert entry["tags"] == ["react"]

    def test_pinned_items_come_first_then_the_newest(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        age(make_item(user, title="Old"), minutes=30)
        age(make_item(user, title="New"), minutes=1)
        age(make_item(user, title="Old pinned", is_pinned=True), minutes=60)

        response = client_for(user).get(URL, {"type": "snippet"})

        assert titles(response) == ["Old pinned", "New", "Old"]


class TestRefused:
    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        assert api_client.get(URL, {"type": "snippet"}).status_code == 403

    def test_another_users_items_never_show(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
    ) -> None:
        make_item(user, title="Mine")
        make_item(other_user, title="Theirs")

        response = client_for(other_user).get(URL, {"type": "snippet"})

        assert titles(response) == ["Theirs"]

    @pytest.mark.parametrize("params", [{}, {"type": ""}, {"type": "widget"}])
    def test_a_missing_or_unknown_type_is_a_400(
        self, user: User, client_for: ClientFor, params: dict[str, str]
    ) -> None:
        response = client_for(user).get(URL, params)

        assert response.status_code == 400
        assert set(response.data) == {"type"}

    def test_another_users_own_type_is_unknown(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
    ) -> None:
        ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=other_user
        )

        response = client_for(user).get(URL, {"type": "recipe"})

        assert response.status_code == 400

    def test_the_users_own_type_is_accepted(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        recipe = ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=user
        )
        make_item(user, title="Dal", item_type=recipe)

        response = client_for(user).get(URL, {"type": "recipe"})

        assert titles(response) == ["Dal"]


class TestPages:
    def test_21_a_page_and_the_rest_on_the_next(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        make_many(make_item, user, PAGE_SIZE + 1)
        client = client_for(user)

        first = client.get(URL, {"type": "snippet"})
        second = client.get(URL, {"type": "snippet", "page": 2})

        assert len(first.data["results"]) == PAGE_SIZE
        assert first.data["count"] == PAGE_SIZE + 1
        assert first.data["total_pages"] == 2
        assert first.data["previous"] is None
        assert "page=2" in first.data["next"]
        assert titles(second) == ["Snippet 21"]
        assert second.data["next"] is None
        assert set(titles(first)).isdisjoint(titles(second))

    def test_a_page_past_the_last_is_a_404(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        make_item(user)

        response = client_for(user).get(URL, {"type": "snippet", "page": 3})

        assert response.status_code == 404

    def test_an_empty_type_has_one_empty_page(
        self, user: User, client_for: ClientFor
    ) -> None:
        response = client_for(user).get(URL, {"type": "link"})

        assert response.status_code == 200
        assert response.data["results"] == []
        assert response.data["count"] == 0
        assert response.data["total_pages"] == 1

    @pytest.mark.parametrize("count", [3, PAGE_SIZE])
    def test_the_query_count_doesnt_grow_with_the_page(
        self, user: User, client_for: ClientFor, make_item: MakeItem, count: int
    ) -> None:
        tag = Tag.objects.create(user=user, name="react")
        for number in range(count):
            make_item(user, title=f"Snippet {number}").tags.add(tag)
        client = client_for(user)
        client.get(URL, {"type": "snippet"})  # warm the session

        with CaptureQueriesContext(connection) as queries:
            client.get(URL, {"type": "snippet"})

        # Session, user, item type, count, items with types, tags.
        assert len(queries) == 6


def detail_url(item_id: object) -> str:
    return f"{URL}{item_id}/"


class TestDetail:
    def test_the_owner_gets_every_field(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user, language="typescript", description="Auth hook")
        item.tags.add(Tag.objects.create(user=user, name="react"))
        collection = Collection.objects.create(user=user, name="React Patterns")
        item.collections.add(collection)

        response = client_for(user).get(detail_url(item.pk))

        assert response.status_code == 200
        data = response.data
        assert set(data) == {
            "id",
            "title",
            "description",
            "content",
            "url",
            "is_favorite",
            "is_pinned",
            "item_type",
            "tags",
            "updated_at",
            "content_type",
            "language",
            "collections",
            "created_at",
        }
        assert data["content_type"] == "TEXT"
        assert data["language"] == "typescript"
        assert data["tags"] == ["react"]
        assert data["collections"] == [
            {"id": str(collection.pk), "name": "React Patterns"}
        ]

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        assert api_client.get(detail_url(item.pk)).status_code == 403

    def test_another_users_item_is_a_404(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
    ) -> None:
        item = make_item(user)

        response = client_for(other_user).get(detail_url(item.pk))

        assert response.status_code == 404

    @pytest.mark.parametrize(
        "item_id", ["not-a-uuid", "00000000-0000-4000-8000-000000000000"]
    )
    def test_a_bad_or_missing_id_is_a_404(
        self, user: User, client_for: ClientFor, item_id: str
    ) -> None:
        assert client_for(user).get(detail_url(item_id)).status_code == 404

    def test_the_list_still_needs_a_type(
        self, user: User, client_for: ClientFor
    ) -> None:
        assert client_for(user).get(URL).status_code == 400

    @pytest.mark.parametrize("tag_count", [0, 3])
    def test_the_query_count_is_fixed(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        tag_count: int,
    ) -> None:
        item = make_item(user)
        for number in range(tag_count):
            item.tags.add(Tag.objects.create(user=user, name=f"tag-{number}"))
            item.collections.add(
                Collection.objects.create(user=user, name=f"Collection {number}")
            )
        client = client_for(user)
        client.get(detail_url(item.pk))  # warm the session

        with CaptureQueriesContext(connection) as queries:
            client.get(detail_url(item.pk))

        # Session, user, item with type, tags, collections.
        assert len(queries) == 5
