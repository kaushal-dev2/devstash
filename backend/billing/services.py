"""Buying Pro. Each function takes the user, so a payment is always their own."""

from datetime import timedelta
from typing import Literal

from django.conf import settings
from django.db import transaction
from django.http import Http404
from django.utils import timezone
from rest_framework.generics import get_object_or_404

from accounts.models import User
from billing.models import Payment
from billing.plans import pro_plan
from billing.providers import get_payment_provider
from billing.providers.mock import MockPaymentProvider


class AlreadyPro(Exception):
    """The user has Pro, so there is nothing to buy yet."""


class OrderClosed(Exception):
    """The order has already been paid, or its payment failed."""


class InvalidSignature(Exception):
    """The provider didn't sign this payment for this order."""


def create_order(user: User) -> Payment:
    """Open an order for a year of Pro at the server's price. Raises `AlreadyPro`."""
    if user.is_pro:
        raise AlreadyPro
    plan = pro_plan()
    provider = get_payment_provider()
    return Payment.objects.create(
        user=user,
        provider=provider.name,
        provider_order_id=provider.create_order(plan.price_paise, plan.currency),
        amount_paise=plan.price_paise,
        currency=plan.currency,
    )


def _lock_payment(user: User, order_id: str, provider_name: str) -> Payment:
    """The user's own order, locked until the transaction ends. Anyone else's is a
    404. Requests for the same order wait here and take turns."""
    return get_object_or_404(
        Payment.objects.select_for_update(),
        user=user,
        provider=provider_name,
        provider_order_id=order_id,
    )


def mock_pay(
    user: User, order_id: str, outcome: Literal["success", "failure"]
) -> tuple[str, str] | None:
    """Simulate the bank. Success gives a payment id and signature but doesn't touch
    the order: only `verify_payment` may mark it paid. Failure closes the order and
    gives None. 404 unless the mock is the provider. Raises `OrderClosed`."""
    provider = get_payment_provider()
    if not isinstance(provider, MockPaymentProvider):
        raise Http404
    with transaction.atomic():
        payment = _lock_payment(user, order_id, provider.name)
        if payment.status != Payment.Status.CREATED:
            raise OrderClosed
        if outcome == "success":
            return provider.pay(order_id)
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=["status", "updated_at"])
        return None


def verify_payment(user: User, order_id: str, payment_id: str, signature: str) -> User:
    """Check the provider's signature, mark the order paid and grant Pro; return the
    user with their new `pro_until`. Verifying the same payment again changes nothing,
    so a lost answer is safe to retry. Raises `InvalidSignature` or `OrderClosed`."""
    provider = get_payment_provider()
    with transaction.atomic():
        payment = _lock_payment(user, order_id, provider.name)
        if not provider.verify_signature(order_id, payment_id, signature):
            raise InvalidSignature
        # Read again under a lock, so two orders paid at once both add their year.
        buyer = User.objects.select_for_update(no_key=True).get(pk=user.pk)
        if payment.status == Payment.Status.PAID:
            if payment.provider_payment_id == payment_id:
                return buyer
            raise OrderClosed
        if payment.status != Payment.Status.CREATED:
            raise OrderClosed
        payment.status = Payment.Status.PAID
        payment.provider_payment_id = payment_id
        payment.save(update_fields=["status", "provider_payment_id", "updated_at"])
        # Added to any time left, so nothing that was paid for is lost.
        start = max(timezone.now(), buyer.pro_until or timezone.now())
        buyer.pro_until = start + timedelta(days=settings.PRO_DURATION_DAYS)
        buyer.save(update_fields=["pro_until"])
        return buyer
