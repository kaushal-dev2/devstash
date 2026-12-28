"""Helpers for calling allauth's browser API like React does.

The client enforces CSRF like a browser: it reads the csrftoken cookie that
GET session sets, then sends it back in the X-CSRFToken header.
"""

import json
import re
from typing import Any
from urllib.parse import unquote

from django.core import mail
from django.test import Client

BASE = "/_allauth/browser/v1/auth"
SESSION = f"{BASE}/session"
LOGIN = f"{BASE}/login"
SIGNUP = f"{BASE}/signup"
VERIFY_EMAIL = f"{BASE}/email/verify"
REQUEST_RESET = f"{BASE}/password/request"
RESET = f"{BASE}/password/reset"


def new_browser() -> Client:
    client = Client(enforce_csrf_checks=True)
    client.get(SESSION)  # sets the csrftoken cookie, as React's first call does
    return client


def send(
    client: Client, method: str, url: str, body: Any = None, **headers: str
) -> Any:
    return getattr(client, method)(
        url,
        data=json.dumps(body) if body is not None else "",
        content_type="application/json",
        HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value,
        **headers,
    )


def error_params(response: Any) -> set[str | None]:
    return {error.get("param") for error in response.json()["errors"]}


def pending_flows(response: Any) -> list[str]:
    """The ids of the flows allauth says are waiting, such as verify_email."""
    flows = response.json()["data"]["flows"]
    return [flow["id"] for flow in flows if flow.get("is_pending")]


def link_key(path: str) -> str:
    """The key from the last email's link to `path`, e.g. /verify-email/.

    allauth URL-encodes the key in the link (":" becomes "%3A"); React Router
    decodes path params, so the page sends the decoded key. So do the tests.
    """
    body = mail.outbox[-1].body
    match = re.search(rf"http://testserver{re.escape(path)}(\S+)", body)
    assert match, f"no {path} link in the email:\n{body}"
    return unquote(match.group(1))
