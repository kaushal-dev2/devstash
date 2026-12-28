"""Sign up, sign in, the session and sign out, through allauth's browser API.

The client enforces CSRF like a browser: it reads the csrftoken cookie that
GET session sets, then sends it back in the X-CSRFToken header.
"""

import json
from typing import Any

import pytest
from django.core.cache import cache
from django.test import Client

from accounts.models import User
from conftest import TEST_PASSWORD

pytestmark = pytest.mark.django_db

BASE = "/_allauth/browser/v1/auth"
SESSION = f"{BASE}/session"
LOGIN = f"{BASE}/login"
SIGNUP = f"{BASE}/signup"


@pytest.fixture(autouse=True)
def no_rate_limit_carry_over() -> None:
    """allauth counts failed logins in the cache; start each test at zero."""
    cache.clear()


@pytest.fixture
def browser() -> Client:
    client = Client(enforce_csrf_checks=True)
    client.get(SESSION)  # sets the csrftoken cookie, as React's first call does
    return client


def send(client: Client, method: str, url: str, body: Any = None) -> Any:
    response = getattr(client, method)(
        url,
        data=json.dumps(body) if body is not None else "",
        content_type="application/json",
        HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value,
    )
    return response


def error_params(response: Any) -> set[str | None]:
    return {error.get("param") for error in response.json()["errors"]}


def test_get_session_sets_the_csrf_cookie_and_says_signed_out() -> None:
    client = Client(enforce_csrf_checks=True)

    response = client.get(SESSION)

    assert response.status_code == 401
    assert response.json()["meta"]["is_authenticated"] is False
    assert "csrftoken" in client.cookies


def test_a_post_without_the_csrf_token_is_refused(browser: Client) -> None:
    response = browser.post(
        SIGNUP,
        data=json.dumps({"email": "new@example.com", "password": TEST_PASSWORD}),
        content_type="application/json",
    )

    assert response.status_code == 403
    assert not User.objects.filter(email="new@example.com").exists()


def test_signup_creates_the_user_and_signs_them_in(browser: Client) -> None:
    response = send(
        browser, "post", SIGNUP, {"email": "new@example.com", "password": TEST_PASSWORD}
    )

    assert response.status_code == 200
    assert response.json()["data"]["user"]["email"] == "new@example.com"
    session = browser.get(SESSION)
    assert session.status_code == 200
    assert session.json()["data"]["user"]["email"] == "new@example.com"
    assert browser.get("/api/dashboard/").status_code == 200


@pytest.mark.parametrize("password", ["short1", "password123", "12345678901"])
def test_signup_refuses_weak_passwords(browser: Client, password: str) -> None:
    response = send(
        browser, "post", SIGNUP, {"email": "new@example.com", "password": password}
    )

    assert response.status_code == 400
    assert error_params(response) == {"password"}
    assert not User.objects.filter(email="new@example.com").exists()


def test_signup_refuses_an_email_already_in_use(browser: Client, user: User) -> None:
    response = send(
        browser, "post", SIGNUP, {"email": user.email, "password": TEST_PASSWORD}
    )

    assert response.status_code == 400
    assert error_params(response) == {"email"}


def test_login_works_for_a_user_made_outside_allauth(
    browser: Client, user: User
) -> None:
    # Users from create_user, createsuperuser and seed_demo have no row in
    # allauth's EmailAddress table; allauth also looks in the User table.
    response = send(
        browser, "post", LOGIN, {"email": user.email, "password": TEST_PASSWORD}
    )

    assert response.status_code == 200
    assert response.json()["data"]["user"]["email"] == user.email


def test_login_refuses_a_wrong_password(browser: Client, user: User) -> None:
    response = send(
        browser, "post", LOGIN, {"email": user.email, "password": "wrong-one-42"}
    )

    assert response.status_code == 400
    assert browser.get(SESSION).status_code == 401


def test_login_refuses_an_unknown_email(browser: Client) -> None:
    response = send(
        browser,
        "post",
        LOGIN,
        {"email": "nobody@example.com", "password": TEST_PASSWORD},
    )

    assert response.status_code == 400


def test_logout_ends_the_session(browser: Client, user: User) -> None:
    send(browser, "post", LOGIN, {"email": user.email, "password": TEST_PASSWORD})

    response = send(browser, "delete", SESSION)

    assert response.status_code == 401
    assert browser.get(SESSION).status_code == 401
    assert browser.get("/api/dashboard/").status_code == 403


def test_signup_stores_the_email_lowercase(browser: Client) -> None:
    send(
        browser, "post", SIGNUP, {"email": "Ana@Example.com", "password": TEST_PASSWORD}
    )

    assert User.objects.get().email == "ana@example.com"


def test_signup_refuses_the_same_email_in_another_case(browser: Client) -> None:
    send(
        browser, "post", SIGNUP, {"email": "ana@example.com", "password": TEST_PASSWORD}
    )
    other = Client(enforce_csrf_checks=True)
    other.get(SESSION)

    response = send(
        other, "post", SIGNUP, {"email": "ANA@example.com", "password": TEST_PASSWORD}
    )

    assert response.status_code == 400
    assert User.objects.count() == 1


def test_login_ignores_the_email_case(browser: Client, user: User) -> None:
    response = send(
        browser, "post", LOGIN, {"email": "USER@EXAMPLE.COM", "password": TEST_PASSWORD}
    )

    assert response.status_code == 200
