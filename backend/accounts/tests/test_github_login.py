"""Sign in with GitHub through allauth's headless browser flow.

GitHub is never called: allauth's HTTP session is replaced with a fake that
answers the token, user and emails requests the way GitHub's API does.
"""

from collections.abc import Iterator
from typing import Any
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import pytest
from allauth.account.models import EmailAddress
from allauth.socialaccount.models import SocialAccount
from django.core import mail
from django.core.cache import cache
from django.test import Client

from accounts.models import User
from accounts.tests.allauth_client import SESSION, new_browser, pending_flows
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

CONFIG = "/_allauth/browser/v1/config"
REDIRECT = "/_allauth/browser/v1/auth/provider/redirect"
CALLBACK = "/accounts/github/login/callback/"
CALLBACK_URL = "/auth/callback?next=/dashboard"
EMAIL = "octo@example.com"
GITHUB_USER = {"id": 4242, "login": "octocat", "name": "Octo Cat", "email": None}


class FakeResponse:
    def __init__(self, data: Any) -> None:
        self.status_code = 200
        self.headers = {"content-type": "application/json"}
        self._data = data
        self.text = self.content = str(data)

    def json(self) -> Any:
        return self._data

    def raise_for_status(self) -> None:
        return None


class FakeGitHub:
    """Stands in for allauth's requests session; GitHub's answers are canned."""

    def __init__(self, emails: list[dict[str, Any]]) -> None:
        self.emails = emails

    def __enter__(self) -> "FakeGitHub":
        return self

    def __exit__(self, *exc: object) -> None:
        return None

    def request(self, method: str, url: str, **kwargs: Any) -> FakeResponse:
        assert url == "https://github.com/login/oauth/access_token"
        return FakeResponse({"access_token": "fake-token", "token_type": "bearer"})

    def get(self, url: str, **kwargs: Any) -> FakeResponse:
        if url == "https://api.github.com/user":
            return FakeResponse(GITHUB_USER)
        assert url == "https://api.github.com/user/emails"
        return FakeResponse(self.emails)


def github_emails(verified: bool = True) -> list[dict[str, Any]]:
    return [{"email": EMAIL, "verified": verified, "primary": True}]


@pytest.fixture(autouse=True)
def github_on(settings: Any) -> None:
    """Fake keys switch GitHub on; verification is required, as locally."""
    settings.SOCIALACCOUNT_PROVIDERS = {
        "github": {"APP": {"client_id": "fake-id", "secret": "fake-secret"}}
    }
    settings.ACCOUNT_EMAIL_VERIFICATION = "mandatory"
    cache.clear()


@pytest.fixture
def fake_github() -> Iterator[FakeGitHub]:
    fake = FakeGitHub(github_emails())
    with patch(
        "allauth.socialaccount.adapter.DefaultSocialAccountAdapter.get_requests_session",
        return_value=fake,
    ):
        yield fake


def start_github(browser: Client, callback_url: str = CALLBACK_URL) -> Any:
    """The form post React's GitHub button makes: real form fields, not JSON."""
    return browser.post(
        REDIRECT,
        {
            "provider": "github",
            "callback_url": callback_url,
            "process": "login",
            "csrfmiddlewaretoken": browser.cookies["csrftoken"].value,
        },
    )


def come_back(browser: Client, **params: str) -> Any:
    """GitHub sends the browser back to our callback with code (or error) and state."""
    authorize = urlsplit(start_github(browser)["Location"])
    state = parse_qs(authorize.query)["state"][0]
    return browser.get(CALLBACK, {"state": state, **params})


def signed_in_email(browser: Client) -> str | None:
    response = browser.get(SESSION)
    if response.status_code != 200:
        return None
    return response.json()["data"]["user"]["email"]


class TestConfig:
    def test_github_is_listed_when_its_keys_are_set(self) -> None:
        providers = Client().get(CONFIG).json()["data"]["socialaccount"]["providers"]

        assert [(p["id"], p["flows"]) for p in providers] == [
            ("github", ["provider_redirect"])
        ]

    def test_github_is_off_without_keys(self, settings: Any) -> None:
        settings.SOCIALACCOUNT_PROVIDERS = {"github": {}}

        data = Client().get(CONFIG).json()["data"]

        assert data["socialaccount"]["providers"] == []


class TestRedirect:
    def test_sends_the_browser_to_github_with_our_callback(self) -> None:
        response = start_github(new_browser())

        assert response.status_code == 302
        url = urlsplit(response["Location"])
        query = parse_qs(url.query)
        assert f"{url.scheme}://{url.netloc}{url.path}" == (
            "https://github.com/login/oauth/authorize"
        )
        assert query["client_id"] == ["fake-id"]
        assert query["redirect_uri"] == [f"http://testserver{CALLBACK}"]
        assert "user:email" in query["scope"][0]

    def test_never_sends_the_browser_to_another_site(self) -> None:
        response = start_github(new_browser(), "https://evil.example/steal")

        # allauth refuses the callback and sends the error to our own page.
        location = urlsplit(response["Location"])
        assert response.status_code == 302
        assert (location.netloc, location.path) == ("testserver", "/auth/callback")
        assert parse_qs(location.query)["error"] == ["unknown"]


class TestCallback:
    def test_a_new_github_user_is_signed_in_and_verified(
        self, fake_github: FakeGitHub
    ) -> None:
        browser = new_browser()

        response = come_back(browser, code="fake-code")

        assert response.status_code == 302
        assert response["Location"] == CALLBACK_URL
        assert signed_in_email(browser) == EMAIL
        user = User.objects.get(email=EMAIL)
        assert EmailAddress.objects.get(user=user, email=EMAIL).verified
        assert SocialAccount.objects.get(user=user).uid == "4242"

    def test_a_second_sign_in_uses_the_same_account(
        self, fake_github: FakeGitHub
    ) -> None:
        come_back(new_browser(), code="fake-code")
        browser = new_browser()

        come_back(browser, code="fake-code")

        assert signed_in_email(browser) == EMAIL
        assert User.objects.filter(email=EMAIL).count() == 1

    def test_a_verified_email_signs_in_to_the_existing_account(
        self, fake_github: FakeGitHub
    ) -> None:
        existing = User.objects.create_user(email=EMAIL, password=TEST_PASSWORD)
        EmailAddress.objects.create(
            user=existing, email=EMAIL, verified=True, primary=True
        )
        browser = new_browser()

        come_back(browser, code="fake-code")

        assert signed_in_email(browser) == EMAIL
        assert User.objects.filter(email=EMAIL).count() == 1
        assert SocialAccount.objects.get(provider="github").user_id == existing.id

    def test_an_existing_account_still_unverified_must_confirm_its_email(
        self, fake_github: FakeGitHub
    ) -> None:
        """GitHub is linked, but allauth still asks the account to verify its own
        address while verification is required (locally); production signs in."""
        existing = User.objects.create_user(email=EMAIL, password=TEST_PASSWORD)
        browser = new_browser()

        response = come_back(browser, code="fake-code")

        assert response["Location"] == CALLBACK_URL
        assert pending_flows(browser.get(SESSION)) == ["verify_email"]
        assert SocialAccount.objects.get(provider="github").user_id == existing.id
        assert mail.outbox[-1].subject.endswith("Please Confirm Your Email Address")

    def test_an_unverified_github_email_is_never_linked_to_an_existing_account(
        self, fake_github: FakeGitHub
    ) -> None:
        existing = User.objects.create_user(email=EMAIL, password=TEST_PASSWORD)
        fake_github.emails = github_emails(verified=False)
        browser = new_browser()

        response = come_back(browser, code="fake-code")

        assert response.status_code == 302
        assert urlsplit(response["Location"]).path == "/auth/callback"
        assert signed_in_email(browser) is None
        assert not SocialAccount.objects.filter(user=existing).exists()

    def test_cancelling_on_github_comes_back_with_an_error(self) -> None:
        browser = new_browser()

        response = come_back(browser, error="access_denied")

        location = urlsplit(response["Location"])
        assert response.status_code == 302
        assert location.path == "/auth/callback"
        assert parse_qs(location.query)["error"] == ["cancelled"]
        assert parse_qs(location.query)["next"] == ["/dashboard"]
        assert signed_in_email(browser) is None
