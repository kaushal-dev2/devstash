"""Uploaded files: what the bytes really are, a safe name, and a safe response.

The browser's file name and type are never trusted for the type: images are
recognised by their first bytes, text by its extension plus valid UTF-8. See
docs/file-storage-plan.md.
"""

import io
import os
import unicodedata

from django.http import FileResponse

IMAGE_TYPES = ("image/png", "image/jpeg", "image/gif", "image/webp")
PDF_TYPE = "application/pdf"
# Extension -> the type the file is served as. Always downloaded, never shown.
TEXT_TYPES = {
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".markdown": "text/markdown; charset=utf-8",
    ".json": "application/json",
    ".yaml": "application/yaml",
    ".yml": "application/yaml",
    ".csv": "text/csv; charset=utf-8",
}
SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
    (b"%PDF-", PDF_TYPE),
)
MAX_NAME_LENGTH = 255  # Item.file_name's max_length


def detect_type(name: str, data: bytes) -> str | None:
    """The file's real content type, or None if it isn't an allowed kind."""
    for signature, content_type in SIGNATURES:
        if data.startswith(signature):
            return content_type
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    text_type = TEXT_TYPES.get(os.path.splitext(name)[1].lower())
    if text_type is None or b"\x00" in data:
        return None
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        return None
    return text_type


def is_image(content_type: str) -> bool:
    return content_type in IMAGE_TYPES


def clean_file_name(name: str) -> str:
    """The name without any folder part or control characters, at most 255
    characters, keeping the extension. Only ever shown, never used as a path."""
    base = name.replace("\\", "/").rsplit("/", 1)[-1]
    base = "".join(c for c in base if unicodedata.category(c)[0] != "C").strip()
    if len(base) > MAX_NAME_LENGTH:
        stem, ext = os.path.splitext(base)
        ext = ext[:20]
        base = stem[: MAX_NAME_LENGTH - len(ext)] + ext
    return base or "upload"


# Files are served from DevStash's own domain, so a malicious upload must never
# run there (docs/file-storage-plan.md, question 2).
FILE_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
}


def file_response(data: bytes, content_type: str, file_name: str) -> FileResponse:
    """The stored type, never one guessed from the name. Allowed images are shown
    inline; everything else, text included, is always downloaded."""
    response = FileResponse(
        io.BytesIO(data),
        content_type=content_type,
        as_attachment=not is_image(content_type),
        filename=file_name or "upload",
    )
    for header, value in FILE_HEADERS.items():
        response[header] = value
    return response
