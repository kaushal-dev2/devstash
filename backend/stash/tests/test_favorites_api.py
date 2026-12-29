"""`GET /api/favorites/`."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta

from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item

URL = "/api/favorites/"
FIXED_TIME = datetime(2026, 12, 1, 10, 0, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]


def age(model: type[Item] | type[Collection], pk: object, minutes: int) -> None:
    model.objects.filter(pk=pk).update(
        updated_at=FIXED_TIME - timedelta(minutes=minutes)
    )


class TestFavorites:
    def test_lists_favorite_items_and_collections_newest_first(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        older = make_item(user, title="Older", is_favorite=True)
        newer = make_item(user, title="Newer", is_favorite=True)
        make_item(user, title="Not a favorite")
        age(Item, older.pk, 10)
        age(Item, newer.pk, 1)
        react = make_collection(user, name="React", is_favorite=True)
        make_collection(user, name="Plain")
        older.collections.add(react)

        response = client_for(user).get(URL)

        assert response.status_code == 200
        assert [i["title"] for i in response.data["items"]] == ["Newer", "Older"]
        assert set(response.data["items"][0]) == {
            "id",
            "title",
            "item_type",
            "updated_at",
        }
        assert response.data["items"][0]["item_type"]["name"] == "snippet"
        assert response.data["collections"] == [
            {
                "id": str(react.pk),
                "name": "React",
                "item_count": 1,
                "updated_at": response.data["collections"][0]["updated_at"],
            }
        ]

    def test_empty_when_nothing_is_a_favorite(
        self, user: User, client_for: ClientFor, make_item: MakeItem
    ) -> None:
        make_item(user)

        response = client_for(user).get(URL)

        assert response.data == {"items": [], "collections": []}

    def test_never_lists_another_users_favorites(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        make_item(other_user, is_favorite=True)
        make_collection(other_user, is_favorite=True)

        assert client_for(user).get(URL).data == {"items": [], "collections": []}

    def test_takes_four_queries_whatever_the_count(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        for number in range(5):
            make_item(user, title=f"Item {number}", is_favorite=True)
            make_collection(user, name=f"C{number}", is_favorite=True)
        client = client_for(user)

        with CaptureQueriesContext(connection) as queries:
            client.get(URL)

        # Session, user, items with their types, collections with counts.
        assert len(queries) == 4

    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        assert api_client.get(URL).status_code == 403
