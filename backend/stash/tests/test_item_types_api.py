"""Tests for GET /api/item-types/."""

from collections.abc import Callable

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Item, ItemType

pytestmark = pytest.mark.django_db

URL = "/api/item-types/"
SYSTEM_ORDER = ["snippet", "prompt", "command", "note", "file", "image", "link"]


def counts(response_data: list[dict]) -> dict[str, int]:
    return {item_type["name"]: item_type["count"] for item_type in response_data}


def link_type() -> ItemType:
    return ItemType.objects.get(name="link", user__isnull=True)


def test_returns_the_7_types_in_order_with_the_users_counts(
    user: User, client_for: Callable[[User], APIClient], make_item: Callable[..., Item]
) -> None:
    make_item(user)
    make_item(user)
    make_item(user, item_type=link_type(), content_type="URL", url="https://a.io")

    response = client_for(user).get(URL)

    assert response.status_code == 200
    assert [t["name"] for t in response.data] == SYSTEM_ORDER
    assert counts(response.data) == {
        "snippet": 2,
        "prompt": 0,
        "command": 0,
        "note": 0,
        "file": 0,
        "image": 0,
        "link": 1,
    }


def test_each_type_has_the_fields_the_frontend_uses(
    user: User, client_for: Callable[[User], APIClient]
) -> None:
    response = client_for(user).get(URL)

    assert response.data[0] == {
        "id": ItemType.objects.get(name="snippet").id,
        "name": "snippet",
        "icon": "Code",
        "color": "#3b82f6",
        "is_system": True,
        "count": 0,
    }


def test_a_signed_out_request_is_refused(api_client: APIClient) -> None:
    assert api_client.get(URL).status_code == 403


def test_another_users_items_are_not_counted(
    user: User,
    other_user: User,
    client_for: Callable[[User], APIClient],
    make_item: Callable[..., Item],
) -> None:
    make_item(other_user)
    make_item(other_user)

    response = client_for(user).get(URL)

    assert set(counts(response.data).values()) == {0}


def test_custom_types_are_not_listed(
    user: User, client_for: Callable[[User], APIClient]
) -> None:
    ItemType.objects.create(name="recipe", icon="Code", color="#123456", user=user)

    response = client_for(user).get(URL)

    assert "recipe" not in counts(response.data)


def test_the_query_count_does_not_grow_with_items(
    user: User, client_for: Callable[[User], APIClient], make_item: Callable[..., Item]
) -> None:
    client = client_for(user)
    make_item(user)
    with CaptureQueriesContext(connection) as one_item:
        client.get(URL)

    for _ in range(9):
        make_item(user, item_type=link_type(), content_type="URL")
    with CaptureQueriesContext(connection) as ten_items:
        client.get(URL)

    assert len(ten_items) == len(one_item)
