from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from billing.providers.base import PaymentProvider
from billing.providers.mock import MockPaymentProvider
from billing.providers.razorpay import RazorpayPaymentProvider


def get_payment_provider() -> PaymentProvider:
    """The provider `PAYMENT_PROVIDER` names. Views and services call only this."""
    if settings.PAYMENT_PROVIDER == "mock":
        return MockPaymentProvider()
    if settings.PAYMENT_PROVIDER == "razorpay":
        return RazorpayPaymentProvider(
            settings.RAZORPAY_KEY_ID,
            settings.RAZORPAY_KEY_SECRET,
            settings.RAZORPAY_WEBHOOK_SECRET,
        )
    raise ImproperlyConfigured(
        f"Unknown PAYMENT_PROVIDER: {settings.PAYMENT_PROVIDER!r}"
    )
