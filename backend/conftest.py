"""Fixtures shared by every test in the backend."""

from collections.abc import Callable
from typing import Any

import pytest
from rest_framework.test import APIClient

from accounts.models import User

TEST_PASSWORD = "a-strong-test-password-42"


@pytest.fixture(autouse=True)
def fast_password_hasher(settings: Any) -> None:
    """Use a fast hasher in tests only: the real one takes about 0.3 s per user."""
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]


@pytest.fixture(autouse=True)
def mock_payments(settings: Any) -> None:
    """Whatever `.env` says, tests use the mock and never see real Razorpay keys."""
    settings.PAYMENT_PROVIDER = "mock"
    settings.RAZORPAY_KEY_ID = ""
    settings.RAZORPAY_KEY_SECRET = ""
    settings.RAZORPAY_WEBHOOK_SECRET = ""


@pytest.fixture
def user(db: None) -> User:
    return User.objects.create_user("user@example.com", TEST_PASSWORD)


@pytest.fixture
def other_user(db: None) -> User:
    return User.objects.create_user("other@example.com", TEST_PASSWORD)


@pytest.fixture
def api_client() -> APIClient:
    """A client that is not signed in."""
    return APIClient()


@pytest.fixture
def client_for() -> Callable[[User], APIClient]:
    """Return a client signed in as the given user: `client_for(user)`."""

    def make(signed_in_user: User) -> APIClient:
        client = APIClient()
        client.force_login(signed_in_user)
        return client

    return make
