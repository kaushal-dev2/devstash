"""The collection API: `/api/collections/` and its options action."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType

URL = "/api/collections/"
FIXED_TIME = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]


def detail_url(collection_id: object) -> str:
    return f"{URL}{collection_id}/"


def age(collection: Collection, minutes: int) -> None:
    Collection.objects.filter(pk=collection.pk).update(
        updated_at=FIXED_TIME - timedelta(minutes=minutes)
    )


def names(response: object) -> list[str]:
    return [c["name"] for c in response.data["results"]]  # type: ignore[attr-defined]


class TestList:
    def test_lists_the_users_collections_newest_first_with_counts(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        older = make_collection(user, name="Older")
        newer = make_collection(user, name="Newer", description="Fresh")
        age(older, 10)
        age(newer, 1)
        note = ItemType.objects.get(name="note", user__isnull=True)
        for item in (make_item(user), make_item(user), make_item(user, item_type=note)):
            item.collections.add(newer)

        response = client_for(user).get(URL)

        assert response.status_code == 200
        assert names(response) == ["Newer", "Older"]
        first = response.data["results"][0]
        assert first["item_count"] == 3
        assert first["description"] == "Fresh"
        assert [(t["name"], t["count"]) for t in first["item_types"]] == [
            ("snippet", 2),
            ("note", 1),
        ]
        assert first["dominant_color"] == first["item_types"][0]["color"]
        assert response.data["results"][1]["item_types"] == []

    def test_paginates_at_21(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        for number in range(22):
            age(make_collection(user, name=f"C{number:02}"), number)

        first = client_for(user).get(URL)
        second = client_for(user).get(URL, {"page": 2})

        assert first.data["count"] == 22
        assert first.data["total_pages"] == 2
        assert len(first.data["results"]) == 21
        assert names(second) == ["C21"]

    def test_never_lists_another_users_collections(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
    ) -> None:
        make_collection(other_user, name="Theirs")

        assert names(client_for(user).get(URL)) == []

    def test_type_summaries_take_one_query_for_the_page(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        for number in range(5):
            make_item(user).collections.add(make_collection(user, name=f"C{number}"))
        client = client_for(user)

        with CaptureQueriesContext(connection) as queries:
            client.get(URL)

        # Session, user, count, collections with item counts, type summaries.
        assert len(queries) == 5

    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        assert api_client.get(URL).status_code == 403


class TestDetail:
    def test_the_owner_sees_a_collection(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        collection = make_collection(user, name="React", description="Hooks")
        make_item(user).collections.add(collection)

        response = client_for(user).get(detail_url(collection.pk))

        assert response.status_code == 200
        assert response.data["name"] == "React"
        assert response.data["item_count"] == 1
        assert response.data["item_types"][0]["name"] == "snippet"
        assert "created_at" in response.data

    @pytest.mark.parametrize("collection_id", ["not-a-uuid", None])
    def test_another_users_or_a_bad_id_is_a_404(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
        collection_id: str | None,
    ) -> None:
        theirs = make_collection(other_user)

        response = client_for(user).get(detail_url(collection_id or theirs.pk))

        assert response.status_code == 404

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_collection: MakeCollection
    ) -> None:
        assert api_client.get(detail_url(make_collection(user).pk)).status_code == 403


class TestCreate:
    def test_the_owner_creates_one(self, user: User, client_for: ClientFor) -> None:
        response = client_for(user).post(
            URL, {"name": "  Python  ", "description": "Scripts"}, format="json"
        )

        assert response.status_code == 201
        assert response.data["name"] == "Python"
        assert response.data["item_count"] == 0
        assert Collection.objects.get(pk=response.data["id"]).user == user

    def test_the_description_is_optional(
        self, user: User, client_for: ClientFor
    ) -> None:
        response = client_for(user).post(URL, {"name": "Go"}, format="json")

        assert response.status_code == 201
        assert response.data["description"] == ""

    @pytest.mark.parametrize(
        ("body", "field"),
        [
            ({}, "name"),
            ({"name": "   "}, "name"),
            ({"name": "x" * 101}, "name"),
            ({"name": "Go", "description": "x" * 501}, "description"),
        ],
    )
    def test_invalid_input_is_a_400(
        self, user: User, client_for: ClientFor, body: dict, field: str
    ) -> None:
        response = client_for(user).post(URL, body, format="json")

        assert response.status_code == 400
        assert field in response.data
        assert not Collection.objects.exists()

    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        response = api_client.post(URL, {"name": "Go"}, format="json")

        assert response.status_code == 403


class TestUpdate:
    def test_the_owner_renames_it(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user, name="Old", description="Kept")

        response = client_for(user).patch(
            detail_url(collection.pk), {"name": "New"}, format="json"
        )

        assert response.status_code == 200
        assert response.data["name"] == "New"
        assert response.data["description"] == "Kept"

    def test_a_blank_name_is_a_400(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        response = client_for(user).patch(
            detail_url(collection.pk), {"name": ""}, format="json"
        )

        assert response.status_code == 400
        assert "name" in response.data

    def test_another_users_is_a_404_and_unchanged(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
    ) -> None:
        theirs = make_collection(other_user, name="Theirs")

        response = client_for(user).patch(
            detail_url(theirs.pk), {"name": "Mine"}, format="json"
        )

        assert response.status_code == 404
        theirs.refresh_from_db()
        assert theirs.name == "Theirs"

    def test_put_is_not_offered(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        response = client_for(user).put(
            detail_url(collection.pk), {"name": "x"}, format="json"
        )

        assert response.status_code == 405

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        response = api_client.patch(
            detail_url(collection.pk), {"name": "x"}, format="json"
        )

        assert response.status_code == 403


class TestDelete:
    def test_the_owner_deletes_it_and_the_items_stay(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        collection = make_collection(user)
        item = make_item(user)
        item.collections.add(collection)

        response = client_for(user).delete(detail_url(collection.pk))

        assert response.status_code == 204
        assert not Collection.objects.filter(pk=collection.pk).exists()
        assert Item.objects.filter(pk=item.pk).exists()
        assert not item.collections.exists()

    def test_another_users_is_a_404_and_kept(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
    ) -> None:
        theirs = make_collection(other_user)

        assert client_for(user).delete(detail_url(theirs.pk)).status_code == 404
        assert Collection.objects.filter(pk=theirs.pk).exists()

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        assert api_client.delete(detail_url(collection.pk)).status_code == 403
        assert Collection.objects.filter(pk=collection.pk).exists()


class TestOptions:
    def test_lists_every_own_collection_by_name(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
    ) -> None:
        for number in range(22):
            make_collection(user, name=f"C{number:02}")
        make_collection(other_user, name="Theirs")

        response = client_for(user).get(f"{URL}options/")

        assert response.status_code == 200
        assert len(response.data) == 22
        assert response.data[0]["name"] == "C00"
        assert set(response.data[0]) == {"id", "name"}

    def test_signed_out_is_refused(self, api_client: APIClient) -> None:
        assert api_client.get(f"{URL}options/").status_code == 403

    def test_the_sidebar_path_still_works(
        self, user: User, client_for: ClientFor
    ) -> None:
        response = client_for(user).get(f"{URL}sidebar/")

        assert response.status_code == 200
        assert set(response.data) == {"favorites", "recents"}
