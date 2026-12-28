"""Django's CSRF origin check, which the Vite dev proxy depends on.

The browser sends `Origin: http://localhost:5173`. A POST passes only when the
Host header Django sees is the same origin, so the proxy must not rewrite Host
(`changeOrigin: false` in `frontend/vite.config.ts`).
"""

from typing import Any

import pytest
from django.test import Client

pytestmark = pytest.mark.django_db

VITE_ORIGIN = "http://localhost:5173"
LOGIN_URL = "/admin/login/"  # a CSRF-protected form that is always mounted


@pytest.fixture(autouse=True)
def dev_hosts(settings: Any) -> None:
    settings.ALLOWED_HOSTS = ["localhost", "127.0.0.1"]


def post_login(host: str) -> int:
    client = Client(enforce_csrf_checks=True)
    client.get(LOGIN_URL, HTTP_HOST=host)  # sets the csrftoken cookie
    token = client.cookies["csrftoken"].value
    response = client.post(
        LOGIN_URL,
        {
            "username": "nobody@example.com",
            "password": "x",
            "csrfmiddlewaretoken": token,
        },
        HTTP_HOST=host,
        HTTP_ORIGIN=VITE_ORIGIN,
    )
    return response.status_code


def test_a_post_passes_when_the_proxy_keeps_the_browsers_host() -> None:
    # 200: the form re-renders with a wrong-password error, so CSRF passed.
    assert post_login("localhost:5173") == 200


def test_a_post_is_refused_when_the_proxy_rewrites_the_host() -> None:
    assert post_login("127.0.0.1:8000") == 403
