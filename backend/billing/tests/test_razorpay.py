"""Razorpay behind the same endpoints. Its HTTP session is replaced with a fake, so the
package's own code runs but nothing is ever sent."""

import hashlib
import hmac
import json
import logging
from collections.abc import Callable
from typing import Any
from unittest.mock import patch

import pytest
import requests
from django.db import connection
from rest_framework.test import APIClient

from accounts.models import User
from billing.models import Payment

KEY_ID, KEY_SECRET = "rzp_test_madeup", "made-up-secret"
ORDERS_URL = "/api/billing/orders/"
VERIFY_URL = "/api/billing/verify/"
ClientFor = Callable[[User], APIClient]


def answer(body: Any, status: int = 200) -> requests.Response:
    response = requests.Response()
    response.status_code = status
    response._content = body if isinstance(body, bytes) else json.dumps(body).encode()
    return response


def refusal(code: str) -> requests.Response:
    return answer({"error": {"code": code, "description": "No"}}, 400)


class FakeSession:
    """Stands in for requests.Session: gives `reply`, or raises it if it's an error."""

    def __init__(self) -> None:
        self.reply: requests.Response | Exception = answer({"id": "order_rzp_1"})
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        self.in_transaction: list[bool] = []

    def _send(self, method: str, url: str, **options: Any) -> requests.Response:
        self.calls.append((method, url, options))
        self.in_transaction.append(len(connection.savepoint_ids) > 0)
        if isinstance(self.reply, Exception):
            raise self.reply
        return self.reply

    def post(self, url: str, **options: Any) -> requests.Response:
        return self._send("post", url, **options)

    def get(self, url: str, **options: Any) -> requests.Response:
        return self._send("get", url, **options)


@pytest.fixture
def razorpay(settings: Any) -> Any:
    settings.PAYMENT_PROVIDER = "razorpay"
    settings.RAZORPAY_KEY_ID = KEY_ID
    settings.RAZORPAY_KEY_SECRET = KEY_SECRET
    session = FakeSession()
    with patch("razorpay.client.requests.Session", return_value=session):
        yield session


def sign(order_id: str, payment_id: str) -> str:
    message = f"{order_id}|{payment_id}".encode()
    return hmac.new(KEY_SECRET.encode(), message, hashlib.sha256).hexdigest()


def payment_reply(**changes: Any) -> requests.Response:
    payment = {
        "id": "pay_1",
        "order_id": "order_rzp_1",
        "amount": 100_000,
        "currency": "INR",
        "status": "captured",
    }
    return answer(payment | changes)


def verify(client: APIClient, **changes: str) -> Any:
    body = {
        "order_id": "order_rzp_1",
        "payment_id": "pay_1",
        "signature": sign("order_rzp_1", "pay_1"),
    }
    return client.post(VERIFY_URL, body | changes, format="json")


def is_pro(user: User) -> bool:
    return User.objects.get(pk=user.pk).is_pro


# Every way a call to Razorpay can fail.
FAILURES = [
    requests.Timeout("slow"),
    requests.ConnectionError("down"),
    answer(b"<html>Bad gateway</html>", 502),
    refusal("BAD_REQUEST_ERROR"),
    refusal("GATEWAY_ERROR"),
    refusal("SERVER_ERROR"),
]


class TestOrders:
    def test_opens_an_order_with_razorpay(
        self, razorpay: FakeSession, user: User, client_for: ClientFor
    ) -> None:
        response = client_for(user).post(ORDERS_URL, {"amount_paise": 1}, format="json")

        assert response.status_code == 201
        assert response.json() == {
            "provider": "razorpay",
            "order_id": "order_rzp_1",
            "amount_paise": 100_000,
            "currency": "INR",
            "key_id": KEY_ID,
        }
        method, url, options = razorpay.calls[0]
        assert (method, url) == ("post", "https://api.razorpay.com/v1/orders")
        assert options["timeout"] == 10
        sent = json.loads(options["data"])
        payment = Payment.objects.get()
        assert sent["amount"] == 100_000
        assert sent["receipt"] == str(payment.id)
        assert sent["payment"]["capture"] == "automatic"
        # Nothing about the user goes to Razorpay, and no secret to the browser.
        assert user.email not in options["data"]
        assert KEY_SECRET not in response.content.decode()

    @pytest.mark.parametrize("failure", FAILURES)
    def test_a_failure_is_503_and_saves_nothing(
        self,
        razorpay: FakeSession,
        user: User,
        client_for: ClientFor,
        caplog: pytest.LogCaptureFixture,
        failure: Any,
    ) -> None:
        razorpay.reply = failure

        with caplog.at_level(logging.DEBUG):
            response = client_for(user).post(ORDERS_URL)

        assert response.status_code == 503
        assert response.json()["code"] == "payments_unavailable"
        assert not Payment.objects.exists()
        assert "Razorpay failed" in caplog.text
        assert KEY_SECRET not in caplog.text

    def test_the_mock_bank_is_switched_off(
        self, razorpay: FakeSession, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        client.post(ORDERS_URL)
        body = {"order_id": "order_rzp_1", "outcome": "success"}

        response = client.post("/api/billing/mock/pay/", body, format="json")

        assert response.status_code == 404


class TestVerifying:
    @pytest.fixture
    def client(
        self, razorpay: FakeSession, user: User, client_for: ClientFor
    ) -> APIClient:
        """Signed in, with an order waiting to be paid."""
        client = client_for(user)
        client.post(ORDERS_URL)
        razorpay.calls.clear()
        razorpay.in_transaction.clear()
        razorpay.reply = payment_reply()
        return client

    def test_a_captured_payment_grants_pro(
        self, client: APIClient, razorpay: FakeSession, user: User
    ) -> None:
        response = verify(client)

        assert response.status_code == 200
        assert response.json()["plan"] == "pro"
        assert is_pro(user)
        method, url, options = razorpay.calls[0]
        assert (method, url) == ("get", "https://api.razorpay.com/v1/payments/pay_1")
        assert options["timeout"] == 10
        # Nothing is locked while Razorpay answers.
        assert razorpay.in_transaction == [False]

    def test_verifying_again_changes_nothing_and_asks_nobody(
        self, client: APIClient, razorpay: FakeSession, user: User
    ) -> None:
        first = verify(client)
        second = verify(client)

        assert second.status_code == 200
        assert second.json() == first.json()
        assert len(razorpay.calls) == 1

    def test_an_authorized_payment_has_to_wait(
        self, client: APIClient, razorpay: FakeSession, user: User
    ) -> None:
        razorpay.reply = payment_reply(status="authorized")

        response = verify(client)

        assert response.status_code == 409
        assert response.json()["code"] == "payment_pending"
        assert not is_pro(user)
        razorpay.reply = payment_reply()
        assert verify(client).status_code == 200

    @pytest.mark.parametrize(
        "changes",
        [
            {"amount": 100},
            {"currency": "USD"},
            {"order_id": "order_other"},
            {"order_id": None},
            {"status": "failed"},
            {"status": "refunded"},
            {"status": "created"},
        ],
        ids=str,
    )
    def test_any_other_payment_is_refused(
        self,
        client: APIClient,
        razorpay: FakeSession,
        user: User,
        changes: dict[str, Any],
    ) -> None:
        razorpay.reply = payment_reply(**changes)

        response = verify(client)

        assert response.status_code == 400
        assert "signature" in response.json()
        assert not is_pro(user)

    @pytest.mark.parametrize("signature", ["0" * 64, "é", "x"])
    def test_a_wrong_signature_is_refused_before_asking(
        self, client: APIClient, razorpay: FakeSession, user: User, signature: str
    ) -> None:
        response = verify(client, signature=signature)

        assert response.status_code == 400
        assert not is_pro(user)
        assert razorpay.calls == []

    @pytest.mark.parametrize("failure", FAILURES)
    def test_a_failure_is_503_and_can_be_retried(
        self, client: APIClient, razorpay: FakeSession, user: User, failure: Any
    ) -> None:
        razorpay.reply = failure

        response = verify(client)

        assert response.status_code == 503
        assert response.json()["code"] == "payments_unavailable"
        assert not is_pro(user)
        razorpay.reply = payment_reply()
        assert verify(client).status_code == 200

    def test_another_users_order_is_404(
        self,
        client: APIClient,
        razorpay: FakeSession,
        other_user: User,
        client_for: ClientFor,
    ) -> None:
        response = verify(client_for(other_user))

        assert response.status_code == 404
        assert razorpay.calls == []
