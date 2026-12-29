"""POST /api/uploads/: size, real type, the shared cap, the hourly limit."""

import struct
import zlib
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APIClient

from accounts.models import User
from stash.models import Item, ItemType, StoredFile
from stash.uploads import clean_file_name, detect_type

URL = "/api/uploads/"
FIXED_TIME = datetime(2026, 12, 29, 10, 0, tzinfo=UTC)
MB = 1024 * 1024
ClientFor = Callable[[User], APIClient]


def png_bytes() -> bytes:
    def chunk(kind: bytes, data: bytes) -> bytes:
        crc = struct.pack(">I", zlib.crc32(kind + data))
        return struct.pack(">I", len(data)) + kind + data + crc

    header = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(b"\x00\xff\x00\x00"))
        + chunk(b"IEND", b"")
    )


IMAGES = {
    "pixel.png": (png_bytes(), "image/png"),
    "photo.jpg": (b"\xff\xd8\xff\xe0\x00\x10JFIF\x00", "image/jpeg"),
    "old.gif": (b"GIF87a\x01\x00\x01\x00\x00\x00\x00;", "image/gif"),
    "anim.gif": (b"GIF89a\x01\x00\x01\x00\x00\x00\x00;", "image/gif"),
    "pic.webp": (b"RIFF\x1a\x00\x00\x00WEBPVP8 \x00\x00", "image/webp"),
}
FILES = {
    "report.pdf": (b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n", "application/pdf"),
    "notes.txt": ("Plain notes, ünïcode\n".encode(), "text/plain; charset=utf-8"),
    "README.md": (b"# Title\n", "text/markdown; charset=utf-8"),
    "long.markdown": (b"## Sub\n", "text/markdown; charset=utf-8"),
    "data.json": (b'{"a": 1}', "application/json"),
    "conf.yaml": (b"a: 1\n", "application/yaml"),
    "conf.yml": (b"b: 2\n", "application/yaml"),
    "table.csv": (b"a,b\n1,2\n", "text/csv; charset=utf-8"),
}
DISGUISED = {
    "evil.png": b"<html><script>alert(1)</script></html>",
    "logo.svg": b'<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>',
    "binary.txt": b"\x7fELF\x02\x01\x01\x00\x00",
    "latin1.txt": "caf\xe9".encode("latin-1"),
    "page.html": b"<html></html>",
    "noext": b"just text",
}


@pytest.fixture(autouse=True)
def fixed_time() -> Any:
    with patch("django.utils.timezone.now", return_value=FIXED_TIME):
        yield


def send(
    client: APIClient, name: str, data: bytes, kind: str = "file", **fields: str
) -> Any:
    upload = SimpleUploadedFile(name, data, content_type="application/octet-stream")
    return client.post(
        URL, {"type": kind, "file": upload, **fields}, format="multipart"
    )


def make_upload(owner: User, created_at: datetime, size: int = 4) -> Item:
    """An upload row made directly, at a chosen time (for the limits)."""
    with patch("django.utils.timezone.now", return_value=created_at):
        item = Item.objects.create(
            user=owner,
            title="Earlier upload",
            content_type=Item.ContentType.FILE,
            item_type=ItemType.objects.get(name="file", user__isnull=True),
            expires_at=created_at + timedelta(hours=1),
        )
    StoredFile.objects.create(
        item=item, data=b"x" * size, content_type="text/plain", size=size
    )
    return item


# --- The required four ---


def test_owner_uploads_a_file(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "notes.txt", b"hello", description="Mine")

    assert response.status_code == 201
    data = response.data
    assert data["title"] == "notes.txt"
    assert data["description"] == "Mine"
    assert data["item_type"]["name"] == "file"
    assert data["content_type"] == "FILE"
    assert data["file_name"] == "notes.txt"
    assert data["file_size"] == 5
    assert data["file_content_type"] == "text/plain; charset=utf-8"
    assert data["expires_at"] == "2026-12-29T11:00:00Z"
    item = Item.objects.get(pk=data["id"])
    assert item.user == user
    assert bytes(item.stored_file.data) == b"hello"


def test_signed_out_is_refused(db: None, api_client: APIClient) -> None:
    assert send(api_client, "notes.txt", b"hello").status_code == 403
    assert not Item.all_objects.exists()


def test_an_upload_belongs_only_to_the_uploader(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    """A `user` field is ignored, and the other user can't see the upload."""
    response = send(client_for(user), "notes.txt", b"hi", user=str(other_user.pk))
    item_id = response.data["id"]

    assert Item.objects.get(pk=item_id).user == user
    assert client_for(other_user).get(f"/api/items/{item_id}/").status_code == 404


@pytest.mark.parametrize(
    ("fields", "error_field"),
    [
        ({"type": "file"}, "file"),
        ({"type": "note", "file": "x"}, "type"),
        ({}, "type"),
    ],
)
def test_invalid_input_is_400(
    user: User, client_for: ClientFor, fields: dict[str, Any], error_field: str
) -> None:
    if fields.get("file") == "x":
        fields["file"] = SimpleUploadedFile("a.txt", b"a")
    response = client_for(user).post(URL, fields, format="multipart")

    assert response.status_code == 400
    assert error_field in response.data


def test_two_files_at_once_are_refused(user: User, client_for: ClientFor) -> None:
    files = [SimpleUploadedFile("a.txt", b"a"), SimpleUploadedFile("b.txt", b"b")]
    response = client_for(user).post(
        URL, {"type": "file", "file": files}, format="multipart"
    )

    assert response.status_code == 400
    assert response.data == {"file": ["Send one file at a time."]}
    assert not Item.all_objects.exists()


def test_json_bodies_are_refused(user: User, client_for: ClientFor) -> None:
    response = client_for(user).post(URL, {"type": "file"}, format="json")
    assert response.status_code == 415


# --- Real types ---


@pytest.mark.parametrize("name", IMAGES)
def test_each_image_type(user: User, client_for: ClientFor, name: str) -> None:
    data, content_type = IMAGES[name]
    response = send(client_for(user), name, data, kind="image")

    assert response.status_code == 201, response.data
    assert response.data["file_content_type"] == content_type
    stored = StoredFile.objects.get(item_id=response.data["id"])
    assert (bytes(stored.data), stored.content_type) == (data, content_type)


@pytest.mark.parametrize("name", FILES)
def test_each_file_type(user: User, client_for: ClientFor, name: str) -> None:
    data, content_type = FILES[name]
    response = send(client_for(user), name, data)

    assert response.status_code == 201, response.data
    stored = StoredFile.objects.get(item_id=response.data["id"])
    assert (bytes(stored.data), stored.content_type) == (data, content_type)


@pytest.mark.parametrize("name", DISGUISED)
@pytest.mark.parametrize("kind", ["file", "image"])
def test_disguised_files_are_refused(
    user: User, client_for: ClientFor, name: str, kind: str
) -> None:
    response = send(client_for(user), name, DISGUISED[name], kind=kind)

    assert response.status_code == 400
    assert list(response.data) == ["file"]
    assert not Item.all_objects.exists()


def test_an_image_sent_as_a_file_is_refused(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "pixel.png", png_bytes(), kind="file")
    assert response.data["file"] == [
        "Upload a PDF or a UTF-8 text file: "
        ".txt, .md, .markdown, .json, .yaml, .yml, .csv."
    ]


def test_a_pdf_sent_as_an_image_is_refused(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "report.pdf", b"%PDF-1.7\n", kind="image")
    assert response.data["file"] == ["This isn't a PNG, JPEG, GIF or WebP image."]


def test_an_empty_file_is_refused(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "empty.txt", b"")
    assert response.status_code == 400
    assert "file" in response.data


# --- Size ---


def test_a_file_over_3_mb_is_refused(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "big.txt", b"a" * (3 * MB + 1))

    assert response.status_code == 400
    assert response.data["file"] == ["Files can be at most 3 MB."]
    assert not Item.all_objects.exists()


def test_a_file_of_exactly_3_mb_is_accepted(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "big.txt", b"a" * (3 * MB))

    assert response.status_code == 201
    assert response.data["file_size"] == 3 * MB


# --- Title and name ---


def test_a_given_title_wins(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "notes.txt", b"hi", title="  My notes ")
    assert response.data["title"] == "My notes"


def test_a_non_ascii_name_round_trips(user: User, client_for: ClientFor) -> None:
    """Browsers send file names as UTF-8; the download header encodes it again."""
    client = client_for(user)
    item_id = send(client, "Notes résumé.md", b"# Hi\n").data["id"]

    response = client.get(f"/api/items/{item_id}/download/")

    assert Item.objects.get(pk=item_id).file_name == "Notes résumé.md"
    assert response["Content-Disposition"] == (
        "attachment; filename*=utf-8''Notes%20r%C3%A9sum%C3%A9.md"
    )


def test_the_name_is_cleaned(user: User, client_for: ClientFor) -> None:
    response = send(client_for(user), "notes\x07.txt", b"hi")
    assert response.data["file_name"] == "notes.txt"


@pytest.mark.parametrize(
    ("name", "cleaned"),
    [
        ("report.pdf", "report.pdf"),
        ("C:\\Users\\me\\secret.txt", "secret.txt"),
        ("../../etc/passwd.txt", "passwd.txt"),
        ("a\r\nSet-Cookie: x.txt", "aSet-Cookie: x.txt"),
        ("résumé.pdf", "résumé.pdf"),
        ("", "upload"),
        ("/", "upload"),
        ("x" * 300 + ".txt", "x" * 251 + ".txt"),
    ],
)
def test_clean_file_name(name: str, cleaned: str) -> None:
    assert clean_file_name(name) == cleaned


def test_detect_type_reads_the_bytes_not_the_name() -> None:
    assert detect_type("photo.txt", png_bytes()) == "image/png"
    assert detect_type("NOTES.TXT", b"hi") == "text/plain; charset=utf-8"
    assert detect_type("a.txt", b"a\x00b") is None
    assert detect_type("pixel.png", b"not a png") is None


# --- The shared cap ---


@override_settings(UPLOAD_TOTAL_MAX_BYTES=10)
def test_a_full_store_refuses_new_uploads(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    make_upload(other_user, FIXED_TIME - timedelta(minutes=5), size=8)

    response = send(client_for(user), "notes.txt", b"abc")

    assert response.status_code == 403
    assert response.data["code"] == "storage_full"
    assert not Item.objects.filter(user=user).exists()


@override_settings(UPLOAD_TOTAL_MAX_BYTES=10)
def test_an_upload_that_fills_the_store_exactly_is_accepted(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    make_upload(other_user, FIXED_TIME - timedelta(minutes=5), size=8)
    assert send(client_for(user), "notes.txt", b"ab").status_code == 201


@override_settings(UPLOAD_TOTAL_MAX_BYTES=10)
def test_expired_uploads_are_purged_first_and_free_space(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    old = make_upload(other_user, FIXED_TIME - timedelta(hours=2), size=8)

    response = send(client_for(user), "notes.txt", b"abc")

    assert response.status_code == 201
    assert not Item.all_objects.filter(pk=old.pk).exists()


# --- Hourly limit ---


def test_the_11th_upload_in_an_hour_is_429(user: User, client_for: ClientFor) -> None:
    for minutes in range(10):
        make_upload(user, FIXED_TIME - timedelta(minutes=50 - minutes))

    response = send(client_for(user), "notes.txt", b"hi")

    assert response.status_code == 429
    # The oldest upload (50 minutes ago) stops counting in 10 minutes.
    assert response["Retry-After"] == "600"


def test_uploads_over_an_hour_old_stop_counting(
    user: User, client_for: ClientFor
) -> None:
    make_upload(user, FIXED_TIME - timedelta(minutes=61))
    for minutes in range(9):
        make_upload(user, FIXED_TIME - timedelta(minutes=30 - minutes))

    assert send(client_for(user), "notes.txt", b"hi").status_code == 201


def test_other_users_uploads_dont_count(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    for minutes in range(10):
        make_upload(other_user, FIXED_TIME - timedelta(minutes=minutes + 1))
    assert send(client_for(user), "notes.txt", b"hi").status_code == 201


def test_refused_uploads_dont_count(user: User, client_for: ClientFor) -> None:
    client = client_for(user)
    for _ in range(10):
        assert send(client, "evil.png", DISGUISED["evil.png"]).status_code == 400
    assert send(client, "notes.txt", b"hi").status_code == 201


# --- The item API stays separate ---


@pytest.mark.parametrize("kind", ["file", "image"])
def test_the_item_api_still_refuses_uploads(
    user: User, client_for: ClientFor, kind: str
) -> None:
    response = client_for(user).post(
        "/api/items/", {"type": kind, "title": "x"}, format="json"
    )
    assert response.status_code == 400
    assert response.data["type"] == [
        "Files and images are uploaded with POST /api/uploads/."
    ]


def test_editing_an_upload_cant_add_content(user: User, client_for: ClientFor) -> None:
    client = client_for(user)
    item_id = send(client, "notes.txt", b"hi").data["id"]

    response = client.patch(
        f"/api/items/{item_id}/",
        {"title": "Renamed", "content": "sneaky"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["title"] == "Renamed"
    assert response.data["content"] == ""
    assert response.data["file_name"] == "notes.txt"
