"""The start-up check: no live keys, and nothing missing when Razorpay is chosen."""

import pytest
from django.core.exceptions import ImproperlyConfigured

from billing.keys import check_payment_settings


@pytest.mark.parametrize("provider", ["mock", "razorpay"])
def test_a_live_key_is_refused_without_showing_it(provider: str) -> None:
    with pytest.raises(ImproperlyConfigured, match="RAZORPAY_KEY_ID") as error:
        check_payment_settings(provider, "rzp_live_madeup", "secret-value")

    assert "madeup" not in str(error.value)
    assert "secret-value" not in str(error.value)


@pytest.mark.parametrize(
    ("key_id", "key_secret", "setting"),
    [
        ("", "secret-value", "RAZORPAY_KEY_ID"),
        ("something_else", "secret-value", "RAZORPAY_KEY_ID"),
        ("rzp_test_madeup", "", "RAZORPAY_KEY_SECRET"),
    ],
)
def test_razorpay_needs_both_keys(key_id: str, key_secret: str, setting: str) -> None:
    with pytest.raises(ImproperlyConfigured, match=f"{setting} must") as error:
        check_payment_settings("razorpay", key_id, key_secret)

    assert "secret-value" not in str(error.value)


def test_test_keys_are_accepted_and_the_mock_needs_none() -> None:
    check_payment_settings("razorpay", "rzp_test_madeup", "secret-value")
    check_payment_settings("mock", "", "")


@pytest.mark.parametrize("provider", ["Razorpay", "razor", ""])
def test_an_unknown_provider_is_refused(provider: str) -> None:
    with pytest.raises(ImproperlyConfigured, match="PAYMENT_PROVIDER must be"):
        check_payment_settings(provider, "rzp_test_madeup", "secret-value")
