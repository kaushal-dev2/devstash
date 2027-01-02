"""The start-up check for payment settings. Called from settings.py, so it must not
import anything that needs Django to be ready."""

from django.core.exceptions import ImproperlyConfigured


def check_payment_settings(provider: str, key_id: str, key_secret: str) -> None:
    """Refuse to start with a live key, an unknown provider, or Razorpay without keys.
    The messages name the setting, never its value."""
    if key_id.startswith("rzp_live_"):
        raise ImproperlyConfigured(
            "RAZORPAY_KEY_ID is a live key. This project accepts test keys only."
        )
    if provider not in ("mock", "razorpay"):
        raise ImproperlyConfigured("PAYMENT_PROVIDER must be mock or razorpay.")
    if provider == "mock":
        return
    if not key_id.startswith("rzp_test_"):
        raise ImproperlyConfigured(
            "PAYMENT_PROVIDER is razorpay, so RAZORPAY_KEY_ID must be a test key "
            "(rzp_test_...)."
        )
    if not key_secret:
        raise ImproperlyConfigured(
            "PAYMENT_PROVIDER is razorpay, so RAZORPAY_KEY_SECRET must be set."
        )
