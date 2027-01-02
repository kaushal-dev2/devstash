from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from billing.providers.base import PaymentProvider
from billing.providers.mock import MockPaymentProvider


def get_payment_provider() -> PaymentProvider:
    """The provider `PAYMENT_PROVIDER` names. Views and services call only this."""
    if settings.PAYMENT_PROVIDER == "mock":
        return MockPaymentProvider()
    raise ImproperlyConfigured(
        f"Unknown PAYMENT_PROVIDER: {settings.PAYMENT_PROVIDER!r}"
    )
