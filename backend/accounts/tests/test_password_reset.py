"""Forgot password and reset password through allauth's browser API."""

from typing import Any

import pytest
from django.core import mail
from django.core.cache import cache

from accounts.models import User
from accounts.tests.allauth_client import (
    LOGIN,
    REQUEST_RESET,
    RESET,
    error_params,
    link_key,
    new_browser,
    send,
)
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

RESET_PATH = "/reset-password/"
NEW_PASSWORD = "a-brand-new-test-password-9"  # a test value, never used for real


@pytest.fixture(autouse=True)
def verification_optional(settings: Any) -> None:
    # Sign-in after the reset is the check; verification is tested elsewhere.
    settings.ACCOUNT_EMAIL_VERIFICATION = "optional"


@pytest.fixture(autouse=True)
def no_rate_limit_carry_over() -> None:
    cache.clear()


def request_reset(email: str) -> Any:
    return send(new_browser(), "post", REQUEST_RESET, {"email": email})


def sign_in(password: str, email: str = "user@example.com") -> int:
    response = send(
        new_browser(), "post", LOGIN, {"email": email, "password": password}
    )
    return response.status_code


def test_a_known_email_gets_a_reset_link(user: User) -> None:
    response = request_reset(user.email)

    assert response.status_code == 200
    assert mail.outbox[-1].to == [user.email]
    assert link_key(RESET_PATH)


def test_an_unknown_email_gets_the_same_answer_and_no_link() -> None:
    response = request_reset("nobody@example.com")

    assert response.status_code == 200
    assert all(RESET_PATH not in message.body for message in mail.outbox)


def test_the_key_can_be_checked_first(user: User) -> None:
    request_reset(user.email)
    browser = new_browser()

    good = browser.get(RESET, HTTP_X_PASSWORD_RESET_KEY=link_key(RESET_PATH))
    bad = browser.get(RESET, HTTP_X_PASSWORD_RESET_KEY="not-a-key")

    assert good.status_code == 200
    assert good.json()["data"]["user"]["email"] == user.email
    assert bad.status_code == 400


def test_reset_sets_the_new_password_and_leaves_you_signed_out(user: User) -> None:
    request_reset(user.email)

    response = send(
        new_browser(),
        "post",
        RESET,
        {"key": link_key(RESET_PATH), "password": NEW_PASSWORD},
    )

    assert response.status_code == 401
    assert sign_in(TEST_PASSWORD) == 400
    assert sign_in(NEW_PASSWORD) == 200


def test_a_weak_password_is_refused(user: User) -> None:
    request_reset(user.email)

    response = send(
        new_browser(),
        "post",
        RESET,
        {"key": link_key(RESET_PATH), "password": "short1"},
    )

    assert response.status_code == 400
    assert error_params(response) == {"password"}
    assert sign_in(TEST_PASSWORD) == 200


def test_a_used_key_is_refused(user: User) -> None:
    request_reset(user.email)
    key = link_key(RESET_PATH)
    send(new_browser(), "post", RESET, {"key": key, "password": NEW_PASSWORD})

    response = send(
        new_browser(), "post", RESET, {"key": key, "password": "another-new-password-8"}
    )

    assert response.status_code == 400
