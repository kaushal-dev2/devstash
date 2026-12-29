"""`GET /api/search/?q=`."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType, Tag

URL = "/api/search/"
FIXED_TIME = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]


def search(client: APIClient, q: str) -> dict:
    response = client.get(URL, {"q": q})
    assert response.status_code == 200, response.data
    return response.data


def titles(data: dict) -> list[str]:
    return [item["title"] for item in data["items"]]


def age(model: type[Item] | type[Collection], pk: object, minutes: int) -> None:
    model.objects.filter(pk=pk).update(
        updated_at=FIXED_TIME - timedelta(minutes=minutes)
    )


class TestMatching:
    @pytest.mark.parametrize(
        "fields",
        [
            {"title": "Zebra helper"},
            {"description": "Handles zebra stripes"},
            {"content": "const zebra = 1"},
            {"url": "https://zebra.example.com/docs"},
        ],
    )
    def test_matches_item_fields_ignoring_case(
        self, user: User, client_for: ClientFor, make_item: MakeItem, fields: dict
    ) -> None:
        item = make_item(user, **({"title": "Plain"} | fields))
        make_item(user, title="Unrelated", content="nothing here")

        data = search(client_for(user), "ZEBRA")

        assert [row["id"] for row in data["items"]] == [str(item.id)]

    def test_matches_a_tag_name_once(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        item = make_item(user, title="Tagged", content="x")
        item.tags.add(
            Tag.objects.create(user=user, name="react-hooks"),
            Tag.objects.create(user=user, name="hooks"),
        )

        assert titles(search(client_for(user), "hooks")) == ["Tagged"]

    def test_matches_the_type_name(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        note = ItemType.objects.get(name="note", user__isnull=True)
        make_item(user, title="A note", content="x", item_type=note)
        make_item(user, title="A snippet", content="x")

        assert titles(search(client_for(user), "note")) == ["A note"]

    def test_matches_collection_name_and_description(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        by_name = make_collection(user, name="Django tips")
        by_description = make_collection(user, name="Web", description="Some django")
        make_collection(user, name="React")

        data = search(client_for(user), "django")

        assert {row["id"] for row in data["collections"]} == {
            str(by_name.id),
            str(by_description.id),
        }

    def test_percent_and_underscore_match_literally(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        make_item(user, title="100% done", content="x")
        make_item(user, title="1000 done", content="x")
        make_item(user, title="snake_case", content="x")
        make_item(user, title="snakeXcase", content="x")

        assert titles(search(client_for(user), "0%")) == ["100% done"]
        assert titles(search(client_for(user), "e_c")) == ["snake_case"]


class TestOrderAndLimits:
    def test_title_matches_come_first_then_newest(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        old_title = make_item(user, title="Old cache", content="x")
        new_title = make_item(user, title="New cache", content="x")
        newest_body = make_item(user, title="Redis", content="cache layer")
        age(Item, old_title.pk, 30)
        age(Item, new_title.pk, 20)
        age(Item, newest_body.pk, 1)

        assert titles(search(client_for(user), "cache")) == [
            "New cache",
            "Old cache",
            "Redis",
        ]

    def test_collection_name_matches_come_first(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        by_description = make_collection(user, name="Misc", description="api notes")
        by_name = make_collection(user, name="API")
        age(Collection, by_name.pk, 30)
        age(Collection, by_description.pk, 1)

        data = search(client_for(user), "api")

        assert [row["name"] for row in data["collections"]] == ["API", "Misc"]

    def test_limits_to_10_items_and_5_collections(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        for n in range(12):
            make_item(user, title=f"Hook {n}")
        for n in range(7):
            make_collection(user, name=f"Hook set {n}")

        data = search(client_for(user), "hook")

        assert len(data["items"]) == 10
        assert len(data["collections"]) == 5


class TestShape:
    def test_item_and_collection_fields(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        item = make_item(user, title="Shape test", description="Short summary")
        collection = make_collection(user, name="Shape set")
        collection.item_links.create(item=item)

        data = search(client_for(user), "shape")

        assert data["items"] == [
            {
                "id": str(item.id),
                "title": "Shape test",
                "item_type": {"name": "snippet", "icon": "Code", "color": "#3b82f6"},
                "preview": "Short summary",
            }
        ]
        assert data["collections"] == [
            {"id": str(collection.id), "name": "Shape set", "item_count": 1}
        ]

    @pytest.mark.parametrize(
        ("fields", "preview"),
        [
            ({"description": "Desc", "url": "https://a.example"}, "Desc"),
            ({"url": "https://a.example"}, "https://a.example"),
            ({"content": "\n\n  first line  \nsecond"}, "first line"),
            ({"content": ""}, ""),
            ({"description": "x" * 100}, "x" * 79 + "…"),
        ],
    )
    def test_preview(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        fields: dict,
        preview: str,
    ) -> None:
        make_item(user, **({"title": "Preview me", "content": ""} | fields))

        assert search(client_for(user), "preview me")["items"][0]["preview"] == (
            preview
        )

    def test_uses_four_queries(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        for n in range(3):
            item = make_item(user, title=f"Query {n}")
            item.tags.add(Tag.objects.create(user=user, name=f"query-{n}"))
            make_collection(user, name=f"Query set {n}")
        client = client_for(user)

        with CaptureQueriesContext(connection) as queries:
            search(client, "query")

        assert len(queries) == 4


class TestAccess:
    def test_leaves_out_other_users_rows(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        make_item(other_user, title="Secret hook")
        make_collection(other_user, name="Secret set")
        tagged = make_item(other_user, title="Other", content="x")
        tagged.tags.add(Tag.objects.create(user=other_user, name="secret"))

        data = search(client_for(user), "secret")

        assert data == {"items": [], "collections": []}

    @pytest.mark.parametrize("params", [{}, {"q": ""}, {"q": "   "}, {"q": "x" * 101}])
    def test_bad_query_is_400(
        self, user: User, client_for: ClientFor, params: dict
    ) -> None:
        response = client_for(user).get(URL, params)

        assert response.status_code == 400
        assert "q" in response.data

    def test_signed_out_is_403(self, api_client: APIClient) -> None:
        assert api_client.get(URL, {"q": "hook"}).status_code == 403
