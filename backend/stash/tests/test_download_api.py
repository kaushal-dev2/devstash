"""GET /api/items/{id}/download/: owner only, the exact bytes, safe headers."""

from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import patch

import pytest
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Item, ItemType
from stash.providers import get_file_storage
from stash.tests.test_uploads_api import FILES, IMAGES

FIXED_TIME = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
ClientFor = Callable[[User], APIClient]
SAFE_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
}


@pytest.fixture(autouse=True)
def fixed_time() -> Any:
    with patch("django.utils.timezone.now", return_value=FIXED_TIME):
        yield


def url(item_id: object) -> str:
    return f"/api/items/{item_id}/download/"


def stored(
    owner: User,
    name: str,
    data: bytes,
    content_type: str,
    expires_in: timedelta = timedelta(minutes=30),
) -> Item:
    type_name = "image" if content_type.startswith("image/") else "file"
    item = Item.objects.create(
        user=owner,
        title=name,
        content_type=Item.ContentType.FILE,
        item_type=ItemType.objects.get(name=type_name, user__isnull=True),
        file_name=name,
        file_size=len(data),
        expires_at=FIXED_TIME + expires_in,
    )
    get_file_storage().save(item, data, content_type)
    return item


def body(response: Any) -> bytes:
    return b"".join(response.streaming_content)


# --- The required four ---


def test_the_owner_gets_the_exact_bytes(user: User, client_for: ClientFor) -> None:
    item = stored(user, "notes.txt", b"hello\n", "text/plain; charset=utf-8")

    response = client_for(user).get(url(item.pk))

    assert response.status_code == 200
    assert body(response) == b"hello\n"
    assert response["Content-Type"] == "text/plain; charset=utf-8"
    assert response["Content-Length"] == "6"
    assert response["Content-Disposition"] == 'attachment; filename="notes.txt"'


def test_signed_out_is_refused(user: User, api_client: APIClient) -> None:
    item = stored(user, "notes.txt", b"hi", "text/plain; charset=utf-8")
    assert api_client.get(url(item.pk)).status_code == 403


def test_another_users_file_is_404(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    item = stored(user, "notes.txt", b"hi", "text/plain; charset=utf-8")
    assert client_for(other_user).get(url(item.pk)).status_code == 404


@pytest.mark.parametrize(
    "item_id", ["not-a-uuid", "7a2d3c4f-0000-4b5e-8c6d-000000000000"]
)
def test_a_bad_id_is_404(user: User, client_for: ClientFor, item_id: str) -> None:
    assert client_for(user).get(url(item_id)).status_code == 404


def test_an_item_with_no_file_is_404(
    user: User, client_for: ClientFor, make_item: Callable[..., Item]
) -> None:
    assert client_for(user).get(url(make_item(user).pk)).status_code == 404


def test_an_expired_upload_is_404_before_the_purge(
    user: User, client_for: ClientFor
) -> None:
    item = stored(
        user, "old.txt", b"hi", "text/plain; charset=utf-8", timedelta(minutes=-1)
    )

    assert client_for(user).get(url(item.pk)).status_code == 404
    assert Item.all_objects.filter(pk=item.pk).exists()


def test_only_get_is_allowed(user: User, client_for: ClientFor) -> None:
    item = stored(user, "notes.txt", b"hi", "text/plain; charset=utf-8")
    assert client_for(user).post(url(item.pk)).status_code == 405


# --- Every format ---


@pytest.mark.parametrize("name", IMAGES)
def test_images_are_shown_inline(user: User, client_for: ClientFor, name: str) -> None:
    data, content_type = IMAGES[name]
    item = stored(user, name, data, content_type)

    response = client_for(user).get(url(item.pk))

    assert body(response) == data
    assert response["Content-Type"] == content_type
    assert response["Content-Disposition"] == f'inline; filename="{name}"'


@pytest.mark.parametrize("name", FILES)
def test_files_are_always_downloaded(
    user: User, client_for: ClientFor, name: str
) -> None:
    data, content_type = FILES[name]
    item = stored(user, name, data, content_type)

    response = client_for(user).get(url(item.pk))

    assert body(response) == data
    assert response["Content-Type"] == content_type
    assert response["Content-Disposition"] == f'attachment; filename="{name}"'


@pytest.mark.parametrize("name", ["notes.txt", "pixel.png"])
def test_every_file_response_has_the_safe_headers(
    user: User, client_for: ClientFor, name: str
) -> None:
    data, content_type = (FILES | IMAGES)[name]
    item = stored(user, name, data, content_type)

    response = client_for(user).get(url(item.pk))

    for header, value in SAFE_HEADERS.items():
        assert response[header] == value
    # Set once, though the security middleware adds nosniff too.
    assert response.headers.get("X-Content-Type-Options") == "nosniff"


def test_a_browser_image_request_works(user: User, client_for: ClientFor) -> None:
    data, content_type = IMAGES["pixel.png"]
    item = stored(user, "pixel.png", data, content_type)

    response = client_for(user).get(
        url(item.pk), HTTP_ACCEPT="image/avif,image/webp,image/apng,*/*;q=0.8"
    )

    assert response.status_code == 200
    assert body(response) == data


# --- File names in the header ---


@pytest.mark.parametrize(
    ("name", "disposition"),
    [
        # No backslash: uploads are cleaned of slashes and backslashes, and on
        # Windows FileResponse's basename() would split the name at one.
        ('a "quoted" name.txt', 'attachment; filename="a \\"quoted\\" name.txt"'),
        ("résumé.txt", "attachment; filename*=utf-8''r%C3%A9sum%C3%A9.txt"),
        (
            "x\r\nSet-Cookie: y.txt",
            "attachment; filename*=utf-8''x%0D%0ASet-Cookie%3A%20y.txt",
        ),
        ("", 'attachment; filename="upload"'),
    ],
)
def test_file_names_are_encoded_safely(
    user: User, client_for: ClientFor, name: str, disposition: str
) -> None:
    """Names are cleaned on upload; this checks the header even for raw ones."""
    item = stored(user, name, b"hi", "text/plain; charset=utf-8")

    response = client_for(user).get(url(item.pk))

    assert response["Content-Disposition"] == disposition
    assert "Set-Cookie" not in response.headers
