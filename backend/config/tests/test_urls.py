"""Which URLs the root URLconf mounts."""

import importlib
from collections.abc import Callable, Iterator
from typing import Any

import pytest
from django.urls import clear_url_caches, resolve

import config.urls


@pytest.fixture
def url_paths(settings: Any) -> Iterator[Callable[[bool], list[str]]]:
    """Reload the root URLs with DEBUG on or off and return their paths."""

    def load(debug: bool) -> list[str]:
        settings.DEBUG = debug
        clear_url_caches()
        urls = importlib.reload(config.urls)
        return [str(pattern.pattern) for pattern in urls.urlpatterns]

    yield load
    load(False)  # back to the URLs the other tests use


@pytest.mark.parametrize("debug", [True, False])
def test_the_dev_sign_in_page_is_gone(
    url_paths: Callable[[bool], list[str]], debug: bool
) -> None:
    assert "api/dev-auth/" not in url_paths(debug)


@pytest.mark.parametrize("debug", [True, False])
def test_allauth_is_mounted_before_the_react_catch_all(
    url_paths: Callable[[bool], list[str]], debug: bool
) -> None:
    paths = url_paths(debug)

    assert paths.index("_allauth/") < len(paths) - 1  # the catch-all stays last


def test_githubs_callback_reaches_allauth() -> None:
    assert resolve("/accounts/github/login/callback/").url_name == "github_callback"
