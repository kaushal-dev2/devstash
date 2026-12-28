"""Smoke tests for the stash admin pages."""

from collections.abc import Callable

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item

pytestmark = pytest.mark.django_db

MODELS = ["itemtype", "tag", "collection", "item", "itemcollection"]


@pytest.fixture
def admin_client(client_for: Callable[[User], APIClient]) -> APIClient:
    # No password: force_login (in client_for) signs in without one.
    superuser = User.objects.create_superuser("admin@example.com")
    return client_for(superuser)


@pytest.mark.parametrize("model", MODELS)
@pytest.mark.parametrize("page", ["changelist", "add"])
def test_list_and_add_pages_load(
    admin_client: APIClient, model: str, page: str
) -> None:
    response = admin_client.get(reverse(f"admin:stash_{model}_{page}"))

    assert response.status_code == 200


def test_an_items_page_shows_its_collection_links(
    admin_client: APIClient,
    user: User,
    make_item: Callable[..., Item],
    make_collection: Callable[..., Collection],
) -> None:
    item = make_item(user)
    item.collections.add(make_collection(user, name="React Patterns"))

    response = admin_client.get(reverse("admin:stash_item_change", args=[item.pk]))

    assert response.status_code == 200
    assert "collection links" in response.text.lower()
    assert "React Patterns" in response.text


def test_the_item_list_can_be_searched_by_title(
    admin_client: APIClient, user: User, make_item: Callable[..., Item]
) -> None:
    make_item(user, title="useAuth Hook")
    make_item(user, title="Docker cleanup")

    response = admin_client.get(
        reverse("admin:stash_item_changelist"), {"q": "useAuth"}
    )

    assert "useAuth Hook" in response.text
    assert "Docker cleanup" not in response.text


def test_the_item_list_runs_the_same_queries_for_1_or_5_items(
    admin_client: APIClient,
    user: User,
    other_user: User,
    make_item: Callable[..., Item],
) -> None:
    """list_select_related loads types and owners with the list: no query per row."""
    url = reverse("admin:stash_item_changelist")
    make_item(user)
    with CaptureQueriesContext(connection) as one_item:
        admin_client.get(url)

    for owner in (user, other_user, other_user, user):
        make_item(owner)
    with CaptureQueriesContext(connection) as five_items:
        admin_client.get(url)

    assert len(five_items) == len(one_item)
