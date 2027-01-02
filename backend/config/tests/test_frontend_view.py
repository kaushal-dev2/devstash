"""Tests for the catch-all that serves React's index.html for page routes."""

from pathlib import Path
from typing import Any

import pytest
from django.test import Client

pytestmark = pytest.mark.django_db

INDEX_HTML = '<!doctype html><div id="root"></div>'


@pytest.fixture
def built_frontend(settings: Any, tmp_path: Path) -> Path:
    """A fake React build in a temporary folder."""
    (tmp_path / "index.html").write_text(INDEX_HTML, encoding="utf-8")
    settings.FRONTEND_BUILD_DIR = tmp_path
    return tmp_path


@pytest.mark.parametrize("path", ["/", "/dashboard", "/items/snippets", "/a/b/c/"])
def test_page_routes_get_index_html(built_frontend: Path, path: str) -> None:
    response = Client().get(path)

    assert response.status_code == 200
    assert response.content.decode() == INDEX_HTML
    assert "no-cache" in response["Cache-Control"]
    # Razorpay's checkout opens bank pages in a popup, which must be able to answer.
    assert response["Cross-Origin-Opener-Policy"] == "same-origin-allow-popups"


@pytest.mark.parametrize(
    "path", ["/api/unknown/", "/api", "/static/missing.js", "/accounts/unknown/"]
)
def test_api_and_static_paths_are_never_caught(built_frontend: Path, path: str) -> None:
    response = Client().get(path)

    assert response.status_code == 404
    assert response.content.decode() != INDEX_HTML


def test_the_admin_still_works_with_or_without_the_slash(built_frontend: Path) -> None:
    assert Client().get("/admin").status_code == 301
    assert Client().get("/admin/")["Location"].startswith("/admin/login/")


def test_a_missing_build_gets_a_404_with_a_hint(settings: Any, tmp_path: Path) -> None:
    settings.FRONTEND_BUILD_DIR = tmp_path  # empty: no index.html

    response = Client().get("/dashboard")

    assert response.status_code == 404
    assert "build_frontend.sh" in response.content.decode()
