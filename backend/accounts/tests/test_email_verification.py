"""Email verification through allauth's browser API, in both modes.

Emails go to Django's test outbox; the tests read the link from there, as a
person would from the runserver log.
"""

from typing import Any

import pytest
from allauth.account.models import EmailAddress
from django.core import mail
from django.core.cache import cache

from accounts.models import User
from accounts.tests.allauth_client import (
    LOGIN,
    SESSION,
    SIGNUP,
    VERIFY_EMAIL,
    link_key,
    new_browser,
    pending_flows,
    send,
)
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

EMAIL = "new@example.com"
VERIFY_PATH = "/verify-email/"


@pytest.fixture(autouse=True)
def no_rate_limit_carry_over() -> None:
    cache.clear()


def sign_up(client: Any, email: str = EMAIL) -> Any:
    return send(client, "post", SIGNUP, {"email": email, "password": TEST_PASSWORD})


def is_verified(email: str) -> bool:
    return EmailAddress.objects.filter(email=email, verified=True).exists()


class TestRequired:
    @pytest.fixture(autouse=True)
    def required(self, settings: Any) -> None:
        settings.ACCOUNT_EMAIL_VERIFICATION = "mandatory"

    def test_sign_up_waits_for_the_email_and_sends_a_link(self) -> None:
        browser = new_browser()

        response = sign_up(browser)

        assert response.status_code == 401
        assert pending_flows(response) == ["verify_email"]
        assert len(mail.outbox) == 1
        assert mail.outbox[0].to == [EMAIL]
        # The link uses the request's host: relative HEADLESS_FRONTEND_URLS work.
        assert link_key(VERIFY_PATH)
        assert browser.get("/api/dashboard/").status_code == 403

    def test_the_key_can_be_checked_before_confirming(self) -> None:
        browser = new_browser()
        sign_up(browser)

        good = browser.get(
            VERIFY_EMAIL, HTTP_X_EMAIL_VERIFICATION_KEY=link_key(VERIFY_PATH)
        )
        bad = browser.get(VERIFY_EMAIL, HTTP_X_EMAIL_VERIFICATION_KEY="not-a-key")

        assert good.status_code == 200
        assert good.json()["data"]["email"] == EMAIL
        assert bad.status_code == 400
        assert not is_verified(EMAIL)

    def test_confirming_in_the_same_browser_signs_in(self) -> None:
        browser = new_browser()
        sign_up(browser)

        response = send(browser, "post", VERIFY_EMAIL, {"key": link_key(VERIFY_PATH)})

        assert response.status_code == 200
        assert response.json()["data"]["user"]["email"] == EMAIL
        assert is_verified(EMAIL)
        assert browser.get("/api/dashboard/").status_code == 200

    def test_confirming_in_another_browser_verifies_then_asks_to_sign_in(
        self,
    ) -> None:
        sign_up(new_browser())
        other = new_browser()

        response = send(other, "post", VERIFY_EMAIL, {"key": link_key(VERIFY_PATH)})

        assert response.status_code == 401
        assert is_verified(EMAIL)
        login = send(other, "post", LOGIN, {"email": EMAIL, "password": TEST_PASSWORD})
        assert login.status_code == 200

    def test_a_bad_key_is_refused(self) -> None:
        response = send(new_browser(), "post", VERIFY_EMAIL, {"key": "not-a-key"})

        assert response.status_code == 400

    def test_an_unverified_user_signing_in_gets_a_new_link(self, user: User) -> None:
        response = send(
            new_browser(),
            "post",
            LOGIN,
            {"email": user.email, "password": TEST_PASSWORD},
        )

        assert response.status_code == 401
        assert pending_flows(response) == ["verify_email"]
        assert mail.outbox[-1].to == [user.email]
        assert link_key(VERIFY_PATH)

    def test_signing_up_with_a_taken_email_looks_the_same(self, user: User) -> None:
        # allauth hides which emails have accounts: same answer, and the owner
        # gets an "account already exists" email instead of a link.
        response = sign_up(new_browser(), email=user.email.upper())

        assert response.status_code == 401
        assert pending_flows(response) == ["verify_email"]
        assert User.objects.count() == 1
        assert mail.outbox[-1].to == [user.email]
        assert VERIFY_PATH not in mail.outbox[-1].body


class TestOptional:
    @pytest.fixture(autouse=True)
    def optional(self, settings: Any) -> None:
        settings.ACCOUNT_EMAIL_VERIFICATION = "optional"

    def test_sign_up_signs_in_at_once_and_still_sends_a_link(self) -> None:
        browser = new_browser()

        response = sign_up(browser)

        assert response.status_code == 200
        assert browser.get(SESSION).status_code == 200
        assert link_key(VERIFY_PATH)
        assert not is_verified(EMAIL)
