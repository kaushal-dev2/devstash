"""Smoke tests for the stash admin pages."""

from collections.abc import Callable
from datetime import datetime, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Collection, Item, ItemType, StoredFile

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


def stored_upload(owner: User, expires_at: datetime) -> Item:
    item = Item.objects.create(
        user=owner,
        title="Expired upload",
        content_type=Item.ContentType.FILE,
        item_type=ItemType.objects.get(name="file", user__isnull=True),
        expires_at=expires_at,
    )
    StoredFile.objects.create(
        item=item, data=b"secret-bytes", content_type="text/plain", size=12
    )
    return item


def test_expired_uploads_stay_in_the_item_admin(
    admin_client: APIClient, user: User
) -> None:
    item = stored_upload(user, timezone.now() - timedelta(minutes=5))

    listed = admin_client.get(reverse("admin:stash_item_changelist"))
    page = admin_client.get(reverse("admin:stash_item_change", args=[item.pk]))

    assert "Expired upload" in listed.content.decode()
    assert page.status_code == 200


def test_the_stored_file_admin_is_read_only_and_hides_the_bytes(
    admin_client: APIClient, user: User
) -> None:
    item = stored_upload(user, timezone.now() + timedelta(minutes=30))

    listed = admin_client.get(reverse("admin:stash_storedfile_changelist"))
    page = admin_client.get(reverse("admin:stash_storedfile_change", args=[item.pk]))
    add = admin_client.get(reverse("admin:stash_storedfile_add"))

    assert listed.status_code == page.status_code == 200
    assert "secret-bytes" not in listed.content.decode() + page.content.decode()
    assert 'name="data"' not in page.content.decode()
    assert add.status_code == 403
