"""GET /api/me/: the signed-in user's own plan and usage."""

from collections.abc import Callable
from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType

URL = "/api/me/"
ClientFor = Callable[[User], APIClient]


def add_item(owner: User, type_name: str = "snippet", **fields: object) -> Item:
    item_type = ItemType.objects.get(name=type_name, user__isnull=True)
    defaults = {"title": "An item", "content_type": Item.ContentType.TEXT}
    return Item.objects.create(user=owner, item_type=item_type, **(defaults | fields))


def add_upload(owner: User) -> Item:
    return add_item(
        owner,
        "file",
        content_type=Item.ContentType.FILE,
        expires_at=timezone.now() + timedelta(hours=1),
    )


def test_a_new_user_is_on_the_free_plan_with_nothing_used(
    user: User, client_for: ClientFor
) -> None:
    response = client_for(user).get(URL)

    assert response.status_code == 200
    assert response.json() == {
        "email": "user@example.com",
        "plan": "free",
        "pro_until": None,
        "usage": {
            "items": {"used": 0, "limit": 50},
            "collections": {"used": 0, "limit": 3},
        },
    }


def test_counts_only_the_users_own_rows(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    add_item(user)
    add_item(user, "link", content_type=Item.ContentType.URL, url="https://a.example")
    add_item(other_user)
    Collection.objects.create(user=user, name="Mine")
    Collection.objects.create(user=other_user, name="Theirs")

    usage = client_for(user).get(URL).json()["usage"]

    assert usage["items"]["used"] == 2
    assert usage["collections"]["used"] == 1


def test_uploads_are_not_counted(user: User, client_for: ClientFor) -> None:
    add_item(user)
    add_upload(user)

    usage = client_for(user).get(URL).json()["usage"]

    assert usage["items"]["used"] == 1


def test_a_pro_user_has_no_limits(user: User, client_for: ClientFor) -> None:
    user.pro_until = timezone.now() + timedelta(days=30)
    user.save()
    add_item(user)

    me = client_for(user).get(URL).json()

    assert me["plan"] == "pro"
    assert me["pro_until"] is not None
    assert me["usage"] == {
        "items": {"used": 1, "limit": None},
        "collections": {"used": 0, "limit": None},
    }


def test_ended_pro_is_the_free_plan_with_its_date_kept(
    user: User, client_for: ClientFor
) -> None:
    user.pro_until = timezone.now() - timedelta(days=1)
    user.save()

    me = client_for(user).get(URL).json()

    assert me["plan"] == "free"
    assert me["pro_until"] is not None
    assert me["usage"]["items"]["limit"] == 50


def test_refuses_a_signed_out_request(api_client: APIClient, db: None) -> None:
    assert api_client.get(URL).status_code == 403
