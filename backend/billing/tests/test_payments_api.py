"""Paying through the mock and verifying: who gets Pro, when, and only once."""

from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import patch

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from accounts.models import User
from billing.models import Payment
from stash.models import Collection

ORDERS_URL = "/api/billing/orders/"
PAY_URL = "/api/billing/mock/pay/"
VERIFY_URL = "/api/billing/verify/"
NOW = datetime(2027, 1, 2, 10, 0, tzinfo=UTC)
YEAR = timedelta(days=365)
ClientFor = Callable[[User], APIClient]


@pytest.fixture(autouse=True)
def fixed_time() -> Iterator[None]:
    with patch("django.utils.timezone.now", return_value=NOW):
        yield


def new_order(client: APIClient) -> str:
    return client.post(ORDERS_URL).json()["order_id"]


def pay(client: APIClient, order_id: str, outcome: str = "success") -> Any:
    body = {"order_id": order_id, "outcome": outcome}
    return client.post(PAY_URL, body, format="json")


def paid_order(client: APIClient) -> dict[str, str]:
    """An order with a successful payment: what the browser sends to verify."""
    order_id = new_order(client)
    return {"order_id": order_id, **pay(client, order_id).json()}


def verify(client: APIClient, body: dict[str, str]) -> Any:
    return client.post(VERIFY_URL, body, format="json")


def set_pro_until(user: User, when: datetime | None) -> None:
    User.objects.filter(pk=user.pk).update(pro_until=when)


def pro_until(user: User) -> datetime | None:
    return User.objects.get(pk=user.pk).pro_until


class TestPaying:
    def test_success_gives_a_signature_but_not_pro(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)

        response = pay(client, new_order(client))

        assert response.status_code == 200
        assert response.json()["payment_id"].startswith("pay_mock_")
        assert len(response.json()["signature"]) == 64
        assert Payment.objects.get().status == Payment.Status.CREATED
        assert pro_until(user) is None

    def test_failure_closes_the_order(self, user: User, client_for: ClientFor) -> None:
        client = client_for(user)
        order_id = new_order(client)

        response = pay(client, order_id, "failure")

        assert response.status_code == 200
        assert response.json() == {"payment_id": None, "signature": None}
        assert Payment.objects.get().status == Payment.Status.FAILED
        assert pro_until(user) is None
        again = pay(client, order_id)
        assert again.status_code == 400
        assert "order_id" in again.json()

    def test_another_users_order_is_404(
        self, user: User, other_user: User, client_for: ClientFor
    ) -> None:
        order_id = new_order(client_for(user))

        response = pay(client_for(other_user), order_id, "failure")

        assert response.status_code == 404
        assert Payment.objects.get().status == Payment.Status.CREATED

    def test_is_404_when_the_provider_is_not_the_mock(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        order_id = new_order(client)

        with patch("billing.services.get_payment_provider", return_value=object()):
            response = pay(client, order_id)

        assert response.status_code == 404

    def test_an_unknown_outcome_is_a_field_error(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)

        response = pay(client, new_order(client), "maybe")

        assert response.status_code == 400
        assert "outcome" in response.json()

    def test_refuses_a_signed_out_request(
        self, api_client: APIClient, db: None
    ) -> None:
        assert pay(api_client, "order_1").status_code == 403


class TestVerifying:
    def test_grants_a_year_and_answers_like_me(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)

        response = verify(client, body)

        assert response.status_code == 200
        assert response.json()["plan"] == "pro"
        assert response.json() == client.get("/api/me/").json()
        payment = Payment.objects.get()
        assert payment.status == Payment.Status.PAID
        assert payment.provider_payment_id == body["payment_id"]
        assert pro_until(user) == NOW + YEAR

    def test_lifts_the_collection_limit(
        self, user: User, client_for: ClientFor
    ) -> None:
        for number in range(3):
            Collection.objects.create(user=user, name=f"Collection {number}")
        client = client_for(user)
        url, fourth = "/api/collections/", {"name": "Fourth"}
        assert client.post(url, fourth, format="json").status_code == 403

        verify(client, paid_order(client))

        assert client.post(url, fourth, format="json").status_code == 201

    @pytest.mark.parametrize("field", ["payment_id", "signature"])
    def test_a_changed_value_is_refused(
        self, user: User, client_for: ClientFor, field: str
    ) -> None:
        client = client_for(user)
        body = paid_order(client)

        response = verify(client, body | {field: body[field][:-1] + "x"})

        assert response.status_code == 400
        assert "signature" in response.json()
        assert Payment.objects.get().status == Payment.Status.CREATED
        assert pro_until(user) is None
        # A bad attempt doesn't spoil the real one.
        assert verify(client, body).status_code == 200

    def test_a_payment_for_another_order_is_refused(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)

        response = verify(client, body | {"order_id": new_order(client)})

        assert response.status_code == 400
        assert pro_until(user) is None

    def test_an_unknown_order_is_404(self, user: User, client_for: ClientFor) -> None:
        client = client_for(user)
        body = paid_order(client) | {"order_id": "order_mock_unknown"}

        assert verify(client, body).status_code == 404

    def test_user_b_cant_use_user_as_payment(
        self, user: User, other_user: User, client_for: ClientFor
    ) -> None:
        body = paid_order(client_for(user))

        response = verify(client_for(other_user), body)

        assert response.status_code == 404
        assert pro_until(user) is None
        assert pro_until(other_user) is None

    def test_the_same_payment_twice_grants_one_year(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)

        first, second = verify(client, body), verify(client, body)

        assert (first.status_code, second.status_code) == (200, 200)
        assert first.json() == second.json()
        assert pro_until(user) == NOW + YEAR

    def test_a_second_payment_for_a_paid_order_is_refused(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)
        other = {"order_id": body["order_id"], **pay(client, body["order_id"]).json()}
        verify(client, body)

        response = verify(client, other)

        assert response.status_code == 400
        assert pro_until(user) == NOW + YEAR

    def test_a_failed_order_cant_be_verified(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)
        pay(client, body["order_id"], "failure")

        response = verify(client, body)

        assert response.status_code == 400
        assert pro_until(user) is None

    def test_two_paid_orders_grant_two_years(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        orders = [paid_order(client), paid_order(client)]

        for body in orders:
            assert verify(client, body).status_code == 200

        assert pro_until(user) == NOW + 2 * YEAR

    @pytest.mark.parametrize(
        ("days_left", "expected"),
        [(-10, NOW + YEAR), (10, NOW + timedelta(days=10) + YEAR)],
        ids=["ended", "still running"],
    )
    def test_time_left_is_kept_and_ended_pro_starts_today(
        self,
        user: User,
        client_for: ClientFor,
        days_left: int,
        expected: datetime,
    ) -> None:
        client = client_for(user)
        body = paid_order(client)
        set_pro_until(user, NOW + timedelta(days=days_left))

        verify(client, body)

        assert pro_until(user) == expected

    @pytest.mark.parametrize("field", ["order_id", "payment_id", "signature"])
    def test_a_missing_field_is_a_field_error(
        self, user: User, client_for: ClientFor, field: str
    ) -> None:
        body = {"order_id": "o", "payment_id": "p", "signature": "s"}
        del body[field]

        response = verify(client_for(user), body)

        assert response.status_code == 400
        assert list(response.json()) == [field]

    def test_refuses_a_signed_out_request(
        self, api_client: APIClient, db: None
    ) -> None:
        body = {"order_id": "o", "payment_id": "p", "signature": "s"}

        assert verify(api_client, body).status_code == 403

    def test_locks_the_payment_and_then_the_user(
        self, user: User, client_for: ClientFor
    ) -> None:
        client = client_for(user)
        body = paid_order(client)

        with CaptureQueriesContext(connection) as queries:
            verify(client, body)

        locks = [
            q["sql"]
            for q in queries
            if "FOR UPDATE" in q["sql"] or "FOR NO KEY UPDATE" in q["sql"]
        ]
        assert len(locks) == 2
        assert 'FROM "billing_payment"' in locks[0]
        assert 'FROM "accounts_user"' in locks[1]
