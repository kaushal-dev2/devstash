"""The mock provider's signatures, and choosing a provider."""

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.test import override_settings

from billing.providers import get_payment_provider
from billing.providers.mock import MockPaymentProvider

mock = MockPaymentProvider()


def test_the_mock_is_the_default() -> None:
    assert get_payment_provider().name == "mock"


@override_settings(PAYMENT_PROVIDER="paypal")
def test_an_unknown_provider_is_refused() -> None:
    with pytest.raises(ImproperlyConfigured, match="paypal"):
        get_payment_provider()


def test_every_order_id_is_different() -> None:
    first, second = (mock.create_order(100_000, "INR", "receipt") for _ in range(2))

    assert first != second


def test_accepts_its_own_signature() -> None:
    signature = mock._sign("order_1", "pay_1")

    assert len(signature) == 64  # SHA-256 in hex
    assert mock.verify_signature("order_1", "pay_1", signature) is True


@pytest.mark.parametrize(
    ("order_id", "payment_id", "change"),
    [
        ("order_2", "pay_1", ""),
        ("order_1", "pay_2", ""),
        ("order_1", "pay_1", "0"),
    ],
    ids=["order", "payment", "signature"],
)
def test_refuses_anything_changed(order_id: str, payment_id: str, change: str) -> None:
    signature = mock._sign("order_1", "pay_1") + change

    assert mock.verify_signature(order_id, payment_id, signature) is False


@pytest.mark.parametrize("signature", ["", "é", "not hex"])
def test_refuses_nonsense_without_crashing(signature: str) -> None:
    assert mock.verify_signature("order_1", "pay_1", signature) is False


def test_a_signature_from_another_secret_is_refused() -> None:
    with override_settings(SECRET_KEY="another-secret"):
        signature = mock._sign("order_1", "pay_1")

    assert mock.verify_signature("order_1", "pay_1", signature) is False
