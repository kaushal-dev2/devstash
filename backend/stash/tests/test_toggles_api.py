"""The favorite and pin toggles on items and collections."""

from collections.abc import Callable
from datetime import UTC, datetime

import pytest
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item

ClientFor = Callable[[User], APIClient]
MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]
LONG_AGO = datetime(2026, 1, 1, tzinfo=UTC)

# (url suffix, model field, answer key)
ITEM_TOGGLES = [
    ("toggle-favorite", "is_favorite"),
    ("toggle-pin", "is_pinned"),
]


def item_url(item_id: object, toggle: str) -> str:
    return f"/api/items/{item_id}/{toggle}/"


def collection_url(collection_id: object) -> str:
    return f"/api/collections/{collection_id}/toggle-favorite/"


def make_old(model: type[Item] | type[Collection], pk: object) -> None:
    """An `updated_at` in the past, so a change by the request would show."""
    model.objects.filter(pk=pk).update(updated_at=LONG_AGO)


@pytest.mark.parametrize(("toggle", "field"), ITEM_TOGGLES)
class TestItemToggles:
    def test_the_owner_flips_it_both_ways_without_moving_updated_at(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        toggle: str,
        field: str,
    ) -> None:
        item = make_item(user)
        make_old(Item, item.pk)
        client = client_for(user)

        on = client.post(item_url(item.pk, toggle))
        item.refresh_from_db()
        assert on.status_code == 200
        assert on.data == {field: True}
        assert getattr(item, field) is True
        assert item.updated_at == LONG_AGO

        off = client.post(item_url(item.pk, toggle))
        item.refresh_from_db()
        assert off.data == {field: False}
        assert getattr(item, field) is False
        assert item.updated_at == LONG_AGO

    def test_another_users_item_is_a_404_and_unchanged(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        toggle: str,
        field: str,
    ) -> None:
        theirs = make_item(other_user)

        response = client_for(user).post(item_url(theirs.pk, toggle))

        assert response.status_code == 404
        theirs.refresh_from_db()
        assert getattr(theirs, field) is False

    def test_a_bad_id_is_a_404(
        self, user: User, client_for: ClientFor, toggle: str, field: str
    ) -> None:
        assert client_for(user).post(item_url("nope", toggle)).status_code == 404

    def test_only_post_is_allowed(
        self,
        user: User,
        client_for: ClientFor,
        make_item: MakeItem,
        toggle: str,
        field: str,
    ) -> None:
        item = make_item(user)

        assert client_for(user).get(item_url(item.pk, toggle)).status_code == 405

    def test_signed_out_is_refused(
        self,
        user: User,
        api_client: APIClient,
        make_item: MakeItem,
        toggle: str,
        field: str,
    ) -> None:
        item = make_item(user)

        assert api_client.post(item_url(item.pk, toggle)).status_code == 403
        item.refresh_from_db()
        assert getattr(item, field) is False


class TestCollectionFavorite:
    def test_the_owner_flips_it_both_ways_without_moving_updated_at(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)
        make_old(Collection, collection.pk)
        client = client_for(user)

        on = client.post(collection_url(collection.pk))
        collection.refresh_from_db()
        assert on.status_code == 200
        assert on.data == {"is_favorite": True}
        assert collection.is_favorite is True
        assert collection.updated_at == LONG_AGO

        off = client.post(collection_url(collection.pk))
        collection.refresh_from_db()
        assert off.data == {"is_favorite": False}
        assert collection.updated_at == LONG_AGO

    def test_another_users_collection_is_a_404_and_unchanged(
        self,
        user: User,
        other_user: User,
        client_for: ClientFor,
        make_collection: MakeCollection,
    ) -> None:
        theirs = make_collection(other_user)

        response = client_for(user).post(collection_url(theirs.pk))

        assert response.status_code == 404
        theirs.refresh_from_db()
        assert theirs.is_favorite is False

    def test_only_post_is_allowed(
        self, user: User, client_for: ClientFor, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        response = client_for(user).get(collection_url(collection.pk))

        assert response.status_code == 405

    def test_signed_out_is_refused(
        self, user: User, api_client: APIClient, make_collection: MakeCollection
    ) -> None:
        collection = make_collection(user)

        assert api_client.post(collection_url(collection.pk)).status_code == 403
