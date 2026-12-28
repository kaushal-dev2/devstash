"""Values config/settings.py computes from the environment."""

import importlib
from collections.abc import Callable, Iterator
from types import ModuleType

import pytest

import config.settings


@pytest.fixture
def load_settings(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[Callable[[str | None], ModuleType]]:
    """Recompute the settings module with EMAIL_VERIFICATION_REQUIRED set or not.

    Only the module's values change; Django's live settings stay as they were.
    """

    def load(value: str | None) -> ModuleType:
        if value is None:
            monkeypatch.delenv("EMAIL_VERIFICATION_REQUIRED", raising=False)
        else:
            monkeypatch.setenv("EMAIL_VERIFICATION_REQUIRED", value)
        return importlib.reload(config.settings)

    yield load
    monkeypatch.undo()
    importlib.reload(config.settings)


@pytest.mark.parametrize(
    ("value", "mode"),
    [(None, "mandatory"), ("True", "mandatory"), ("False", "optional")],
)
def test_email_verification_follows_the_switch(
    load_settings: Callable[[str | None], ModuleType], value: str | None, mode: str
) -> None:
    assert load_settings(value).ACCOUNT_EMAIL_VERIFICATION == mode


def test_every_email_link_points_at_a_react_page() -> None:
    assert config.settings.HEADLESS_FRONTEND_URLS == {
        "account_confirm_email": "/verify-email/{key}",
        "account_reset_password": "/forgot-password",
        "account_reset_password_from_key": "/reset-password/{key}",
        "account_signup": "/register",
        "socialaccount_login_error": "/auth/callback",
        "socialaccount_signup": "/auth/callback",
    }
