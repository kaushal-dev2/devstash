"""Tests for GET /api/items/?type=: one type's items, pinned first, a page at a time."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import patch

import pytest
from django.db import IntegrityError, connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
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
            "file_name",
            "file_size",
            "expires_at",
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

    def test_an_unknown_type_is_a_400(self, user: User, client_for: ClientFor) -> None:
        response = client_for(user).get(URL, {"type": "widget"})

        assert response.status_code == 400
        assert set(response.data) == {"type"}

    # An empty `?type=` counts as no type, since the field is optional now.
    @pytest.mark.parametrize("params", [{}, {"type": ""}])
    def test_no_type_or_collection_is_a_400(
        self, user: User, client_for: ClientFor, params: dict[str, str]
    ) -> None:
        response = client_for(user).get(URL, params)

        assert response.status_code == 400
        assert set(response.data) == {"non_field_errors"}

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
            "file_name",
            "file_size",
            "expires_at",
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


def snippet_body(**overrides: object) -> dict:
    body: dict = {
        "type": "snippet",
        "title": "useAuth Hook",
        "description": "Auth hook",
        "content": "export function useAuth() {}",
        "language": "typescript",
        "tags": ["react"],
    }
    return body | overrides


class TestCreate:
    def test_the_owner_creates_a_snippet(
        self, user: User, client_for: ClientFor
    ) -> None:
        response = client_for(user).post(URL, snippet_body(), format="json")

        assert response.status_code == 201
        assert response.data["title"] == "useAuth Hook"
        assert response.data["content_type"] == "TEXT"
        assert response.data["language"] == "typescript"
        assert response.data["tags"] == ["react"]
        assert response.data["collections"] == []
        item = Item.objects.get(pk=response.data["id"])
        assert item.user == user
        assert item.item_type == system_type("snippet")

    @pytest.mark.parametrize("type_name", ["prompt", "command", "note"])
    def test_each_text_type_can_be_created(
        self, user: User, client_for: ClientFor, type_name: str
    ) -> None:
        response = client_for(user).post(
            URL, snippet_body(type=type_name), format="json"
        )

        assert response.status_code == 201
        assert response.data["item_type"]["name"] == type_name
        assert response.data["content_type"] == "TEXT"

    def test_a_link_is_saved_with_its_url_only(
        self, user: User, client_for: ClientFor
    ) -> None:
        body = snippet_body(type="link", url="https://tailwindcss.com/docs")

        response = client_for(user).post(URL, body, format="json")

        assert response.status_code == 201
        assert response.data["content_type"] == "URL"
        assert response.data["url"] == "https://tailwindcss.com/docs"
        assert response.data["content"] == ""
        assert response.data["language"] == ""

    def test_unused_fields_are_saved_empty(
        self, user: User, client_for: ClientFor
    ) -> None:
        body = snippet_body(type="note", url="https://example.com", language="python")

        response = client_for(user).post(URL, body, format="json")

        assert response.status_code == 201
        assert response.data["url"] == ""
        assert response.data["language"] == ""

    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        response = api_client.post(URL, snippet_body(), format="json")

        assert response.status_code == 403
        assert not Item.objects.exists()

    @pytest.mark.parametrize(
        ("overrides", "field"),
        [
            ({"title": ""}, "title"),
            ({"title": "x" * 201}, "title"),
            ({"type": "link", "url": ""}, "url"),
            ({"type": "link", "url": "ftp://example.com/file"}, "url"),
            ({"type": "link", "url": "not a url"}, "url"),
            ({"type": "widget"}, "type"),
            ({"type": "file"}, "type"),
            ({"type": "image"}, "type"),
            ({"language": "x" * 31}, "language"),
            ({"tags": ["x" * 51]}, "tags"),
            ({"tags": [f"tag-{n}" for n in range(21)]}, "tags"),
        ],
    )
    def test_invalid_input_is_a_400_with_field_errors(
        self, user: User, client_for: ClientFor, overrides: dict, field: str
    ) -> None:
        response = client_for(user).post(URL, snippet_body(**overrides), format="json")

        assert response.status_code == 400
        # Flat {"field": ["message"]}, which the browser shows under the field.
        assert all(isinstance(message, str) for message in response.data[field])
        assert not Item.objects.exists()

    def test_another_users_own_type_is_refused(
        self, user: User, other_user: User, client_for: ClientFor
    ) -> None:
        ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=other_user
        )

        response = client_for(user).post(
            URL, snippet_body(type="recipe"), format="json"
        )

        assert response.status_code == 400
        assert "type" in response.data


class TestCreateTags:
    def test_names_are_trimmed_lowercased_and_deduplicated(
        self, user: User, client_for: ClientFor
    ) -> None:
        body = snippet_body(tags=["React", " react ", "HOOKS", "", "  "])

        response = client_for(user).post(URL, body, format="json")

        assert response.status_code == 201
        assert sorted(response.data["tags"]) == ["hooks", "react"]
        assert Tag.objects.filter(user=user).count() == 2

    def test_an_existing_tag_is_reused(self, user: User, client_for: ClientFor) -> None:
        existing = Tag.objects.create(user=user, name="react")

        response = client_for(user).post(URL, snippet_body(), format="json")

        assert Item.objects.get(pk=response.data["id"]).tags.get() == existing
        assert Tag.objects.filter(user=user).count() == 1

    def test_another_users_tag_is_never_used(
        self, user: User, other_user: User, client_for: ClientFor
    ) -> None:
        theirs = Tag.objects.create(user=other_user, name="react")

        response = client_for(user).post(URL, snippet_body(), format="json")

        tag = Item.objects.get(pk=response.data["id"]).tags.get()
        assert tag != theirs
        assert tag.user == user

    def test_a_failed_save_leaves_no_tags_behind(
        self, user: User, client_for: ClientFor
    ) -> None:
        real_get_or_create = Tag.objects.get_or_create
        calls: list[str] = []

        def first_works_then_fails(**fields: Any) -> tuple[Tag, bool]:
            """The first tag is really created, inside the request; the second fails."""
            calls.append(fields["name"])
            if len(calls) > 1:
                raise IntegrityError("boom")
            return real_get_or_create(**fields)

        client = client_for(user)
        with (
            patch(
                "stash.services.Tag.objects.get_or_create",
                side_effect=first_works_then_fails,
            ),
            pytest.raises(IntegrityError),
        ):
            client.post(URL, snippet_body(tags=["react", "hooks"]), format="json")

        assert calls == ["react", "hooks"]
        assert not Item.objects.exists()
        assert not Tag.objects.exists()


class TestUpdate:
    def test_the_owner_changes_every_field(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user, title="Old", language="javascript")
        body = {
            "title": "New",
            "description": "Now described",
            "content": "export const x = 1",
            "language": "typescript",
            "tags": ["React", "hooks"],
        }

        response = client_for(user).patch(detail_url(item.pk), body, format="json")

        assert response.status_code == 200
        assert response.data["title"] == "New"
        assert response.data["description"] == "Now described"
        assert response.data["content"] == "export const x = 1"
        assert response.data["language"] == "typescript"
        assert sorted(response.data["tags"]) == ["hooks", "react"]
        item.refresh_from_db()
        assert item.title == "New"

    def test_tags_sent_replace_the_old_ones(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)
        item.tags.add(Tag.objects.create(user=user, name="old"))

        response = client_for(user).patch(
            detail_url(item.pk), {"tags": ["new"]}, format="json"
        )

        assert response.data["tags"] == ["new"]
        assert Tag.objects.filter(user=user, name="old").exists()  # kept, unused

    def test_tags_left_out_stay(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)
        item.tags.add(Tag.objects.create(user=user, name="react"))

        response = client_for(user).patch(
            detail_url(item.pk), {"title": "Renamed"}, format="json"
        )

        assert response.data["tags"] == ["react"]
        assert response.data["content"] == "const useAuth = () => {}"

    def test_the_type_cant_change(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        response = client_for(user).patch(
            detail_url(item.pk), {"type": "note"}, format="json"
        )

        assert response.status_code == 400
        assert "type" in response.data
        item.refresh_from_db()
        assert item.item_type.name == "snippet"

    @pytest.mark.parametrize("url", ["", "ftp://example.com/file"])
    def test_a_link_keeps_a_valid_url(
        self, user: User, client_for: ClientFor, make_item: MakeItem, url: str
    ) -> None:
        link = make_item(
            user,
            item_type=system_type("link"),
            content_type=Item.ContentType.URL,
            content="",
            url="https://tailwindcss.com",
        )

        response = client_for(user).patch(
            detail_url(link.pk), {"url": url}, format="json"
        )

        assert response.status_code == 400
        assert "url" in response.data
        link.refresh_from_db()
        assert link.url == "https://tailwindcss.com"

    def test_fields_the_type_doesnt_use_stay_empty(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        note = make_item(user, item_type=system_type("note"))

        response = client_for(user).patch(
            detail_url(note.pk),
            {"url": "https://example.com", "language": "python"},
            format="json",
        )

        assert response.status_code == 200
        assert response.data["url"] == ""
        assert response.data["language"] == ""

    def test_a_blank_title_is_refused(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        response = client_for(user).patch(
            detail_url(item.pk), {"title": "  "}, format="json"
        )

        assert response.status_code == 400
        assert "title" in response.data

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        response = api_client.patch(
            detail_url(item.pk), {"title": "Hacked"}, format="json"
        )

        assert response.status_code == 403

    def test_another_users_item_is_a_404_and_unchanged(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
    ) -> None:
        item = make_item(user, title="Mine")

        response = client_for(other_user).patch(
            detail_url(item.pk), {"title": "Theirs", "tags": ["x"]}, format="json"
        )

        assert response.status_code == 404
        item.refresh_from_db()
        assert item.title == "Mine"
        assert not item.tags.exists()

    def test_put_is_not_offered(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        response = client_for(user).put(
            detail_url(item.pk), {"title": "x"}, format="json"
        )

        assert response.status_code == 405


class TestDelete:
    def test_the_owner_deletes_and_tags_stay(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user)
        item.tags.add(Tag.objects.create(user=user, name="react"))
        collection = Collection.objects.create(user=user, name="Kept")
        item.collections.add(collection)

        response = client_for(user).delete(detail_url(item.pk))

        assert response.status_code == 204
        assert not Item.objects.filter(pk=item.pk).exists()
        assert Tag.objects.filter(user=user, name="react").exists()
        assert Collection.objects.filter(pk=collection.pk).exists()

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_item: MakeItem
    ) -> None:
        item = make_item(user)

        assert api_client.delete(detail_url(item.pk)).status_code == 403
        assert Item.objects.filter(pk=item.pk).exists()

    def test_another_users_item_is_a_404_and_kept(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
    ) -> None:
        item = make_item(user)

        response = client_for(other_user).delete(detail_url(item.pk))

        assert response.status_code == 404
        assert Item.objects.filter(pk=item.pk).exists()


class TestListByCollection:
    def test_lists_a_collections_items_of_every_type(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: Callable[..., Collection],
    ) -> None:
        collection = make_collection(user)
        snippet = make_item(user, title="Snippet")
        note = make_item(user, title="Note", item_type=system_type("note"))
        make_item(user, title="Outside")
        age(snippet, 5)
        age(note, 1)
        for item in (snippet, note):
            item.collections.add(collection)

        response = client_for(user).get(URL, {"collection": str(collection.pk)})

        assert response.status_code == 200
        assert titles(response) == ["Note", "Snippet"]

    def test_another_users_collection_is_unknown(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: Callable[..., Collection],
    ) -> None:
        theirs = make_collection(other_user)

        response = client_for(user).get(URL, {"collection": str(theirs.pk)})

        assert response.status_code == 400
        assert set(response.data) == {"collection"}

    def test_type_and_collection_together_is_a_400(
        self,
        user: User,
        client_for: ClientFor,
        make_collection: Callable[..., Collection],
    ) -> None:
        collection = make_collection(user)

        response = client_for(user).get(
            URL, {"type": "snippet", "collection": str(collection.pk)}
        )

        assert response.status_code == 400


class TestItemCollections:
    def test_create_puts_the_item_in_own_collections(
        self,
        user: User,
        client_for: ClientFor,
        make_collection: Callable[..., Collection],
    ) -> None:
        first = make_collection(user, name="First")
        second = make_collection(user, name="Second")

        response = client_for(user).post(
            URL,
            snippet_body(collection_ids=[str(first.pk), str(second.pk), str(first.pk)]),
            format="json",
        )

        assert response.status_code == 201
        assert sorted(c["name"] for c in response.data["collections"]) == [
            "First",
            "Second",
        ]

    def test_create_refuses_another_users_collection(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: Callable[..., Collection],
    ) -> None:
        theirs = make_collection(other_user)

        response = client_for(user).post(
            URL, snippet_body(collection_ids=[str(theirs.pk)]), format="json"
        )

        assert response.status_code == 400
        assert response.data["collection_ids"] == ["Choose only your own collections."]
        assert not Item.objects.exists()

    def test_edit_replaces_collections_and_touches_them(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: Callable[..., Collection],
    ) -> None:
        kept = make_collection(user, name="Kept")
        left = make_collection(user, name="Left")
        joined = make_collection(user, name="Joined")
        untouched = make_collection(user, name="Untouched")
        # A day ago, so any update by the request is certainly later.
        long_ago = timezone.now() - timedelta(days=1)
        for collection in (kept, left, joined, untouched):
            Collection.objects.filter(pk=collection.pk).update(updated_at=long_ago)
        item = make_item(user)
        item.collections.add(kept, left)

        response = client_for(user).patch(
            detail_url(item.pk),
            {"collection_ids": [str(kept.pk), str(joined.pk)]},
            format="json",
        )

        assert response.status_code == 200
        assert sorted(c["name"] for c in response.data["collections"]) == [
            "Joined",
            "Kept",
        ]
        moved = {
            c.name
            for c in Collection.objects.filter(user=user, updated_at__gt=long_ago)
        }
        assert moved == {"Left", "Joined"}

    def test_edit_without_collection_ids_keeps_them(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: Callable[..., Collection],
    ) -> None:
        collection = make_collection(user)
        item = make_item(user)
        item.collections.add(collection)

        response = client_for(user).patch(
            detail_url(item.pk), {"title": "Renamed"}, format="json"
        )

        assert [c["name"] for c in response.data["collections"]] == ["React Patterns"]

    def test_edit_refuses_another_users_collection(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: Callable[..., Collection],
    ) -> None:
        theirs = make_collection(other_user)
        item = make_item(user)

        response = client_for(user).patch(
            detail_url(item.pk), {"collection_ids": [str(theirs.pk)]}, format="json"
        )

        assert response.status_code == 400
        assert "collection_ids" in response.data
        assert not item.collections.exists()
