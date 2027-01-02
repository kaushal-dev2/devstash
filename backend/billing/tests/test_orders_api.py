"""POST /api/billing/orders/: the server's price, and the hourly limit."""

from collections.abc import Callable
from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from billing.models import Payment

URL = "/api/billing/orders/"
ClientFor = Callable[[User], APIClient]


def add_orders(owner: User, count: int, minutes_ago: int = 5) -> None:
    for number in range(count):
        payment = Payment.objects.create(
            user=owner,
            provider="mock",
            provider_order_id=f"order_{owner.pk}_{minutes_ago}_{number}",
            amount_paise=100_000,
        )
        # created_at is set on save, so move it afterwards.
        Payment.objects.filter(pk=payment.pk).update(
            created_at=timezone.now() - timedelta(minutes=minutes_ago)
        )


def test_a_free_user_gets_an_order_at_the_servers_price(
    user: User, client_for: ClientFor
) -> None:
    response = client_for(user).post(URL)

    assert response.status_code == 201
    payment = Payment.objects.get()
    assert response.json() == {
        "provider": "mock",
        "order_id": payment.provider_order_id,
        "amount_paise": 100_000,
        "currency": "INR",
        "key_id": None,
    }
    assert payment.user == user
    assert payment.status == Payment.Status.CREATED
    assert payment.provider_payment_id == ""


def test_an_order_alone_does_not_give_pro(user: User, client_for: ClientFor) -> None:
    client_for(user).post(URL)

    user.refresh_from_db()
    assert user.is_pro is False


def test_an_amount_from_the_browser_is_ignored(
    user: User, client_for: ClientFor
) -> None:
    body = {"amount_paise": 1, "currency": "USD", "status": "paid"}

    response = client_for(user).post(URL, body, format="json")

    assert response.json()["amount_paise"] == 100_000
    payment = Payment.objects.get()
    assert (payment.amount_paise, payment.currency) == (100_000, "INR")
    assert payment.status == Payment.Status.CREATED


def test_a_pro_user_is_refused(user: User, client_for: ClientFor) -> None:
    user.pro_until = timezone.now() + timedelta(days=1)
    user.save()

    response = client_for(user).post(URL)

    assert response.status_code == 403
    assert response.json()["code"] == "already_pro"
    assert not Payment.objects.exists()


def test_a_user_whose_pro_ended_can_order(user: User, client_for: ClientFor) -> None:
    user.pro_until = timezone.now() - timedelta(days=1)
    user.save()

    assert client_for(user).post(URL).status_code == 201


@pytest.mark.django_db
def test_refuses_a_signed_out_request(api_client: APIClient) -> None:
    assert api_client.post(URL).status_code == 403
    assert not Payment.objects.exists()


def test_the_11th_order_in_an_hour_is_429(user: User, client_for: ClientFor) -> None:
    add_orders(user, 9)
    client = client_for(user)

    assert client.post(URL).status_code == 201
    response = client.post(URL)

    assert response.status_code == 429
    assert 0 < int(response["Retry-After"]) <= 55 * 60
    assert Payment.objects.count() == 10


def test_older_orders_and_other_users_orders_dont_count(
    user: User, other_user: User, client_for: ClientFor
) -> None:
    add_orders(user, 10, minutes_ago=61)
    add_orders(other_user, 10)

    assert client_for(user).post(URL).status_code == 201
