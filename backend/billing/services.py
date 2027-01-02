"""Buying Pro. Each function takes the user, so a payment is always their own."""

import logging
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
from billing.providers.razorpay import RazorpayPaymentProvider

logger = logging.getLogger(__name__)


class AlreadyPro(Exception):
    """The user has Pro, so there is nothing to buy yet."""


class OrderClosed(Exception):
    """The order has already been paid, or its payment failed."""


class InvalidPayment(Exception):
    """Not a successful payment for this order: the signature or details are wrong."""


class PaymentPending(Exception):
    """The payment is real, but the money hasn't been taken yet."""


def create_order(user: User) -> Payment:
    """Open an order for a year of Pro at the server's price. Raises `AlreadyPro`, or
    `PaymentsUnavailable`, in which case nothing is saved."""
    if user.is_pro:
        raise AlreadyPro
    plan = pro_plan()
    provider = get_payment_provider()
    payment = Payment(
        user=user,
        provider=provider.name,
        amount_paise=plan.price_paise,
        currency=plan.currency,
    )
    payment.provider_order_id = provider.create_order(
        payment.amount_paise, payment.currency, receipt=str(payment.id)
    )
    payment.save()
    return payment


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
    """Check the provider's signature and that the money was taken, then grant Pro;
    return the user with their new `pro_until`. Verifying the same payment again
    changes nothing, so a lost answer is safe to retry. Raises `InvalidPayment`,
    `PaymentPending`, `OrderClosed` or `PaymentsUnavailable`."""
    provider = get_payment_provider()
    payment = get_object_or_404(
        Payment, user=user, provider=provider.name, provider_order_id=order_id
    )
    if not provider.verify_signature(order_id, payment_id, signature):
        raise InvalidPayment
    # Ask the provider before locking anything: its answer can take seconds.
    if payment.status == Payment.Status.CREATED:
        state = provider.payment_state(
            payment_id, order_id, payment.amount_paise, payment.currency
        )
        if state == "authorized":
            raise PaymentPending
        if state == "invalid":
            raise InvalidPayment
    return _settle(payment, payment_id)


def handle_webhook(body: bytes, signature: str) -> None:
    """Grant Pro for a payment Razorpay tells us about, even if the browser never came
    back. Returns quietly for anything that isn't news, so Razorpay stops resending.
    404 unless Razorpay is the provider. Raises `InvalidWebhook` or
    `PaymentsUnavailable`."""
    provider = get_payment_provider()
    if not isinstance(provider, RazorpayPaymentProvider):
        raise Http404
    paid = provider.read_webhook(body, signature)
    if paid is None:
        return
    payment = Payment.objects.filter(
        provider=provider.name, provider_order_id=paid["order_id"]
    ).first()
    if payment is None:
        return
    state = provider.state_of(
        paid, payment.provider_order_id, payment.amount_paise, payment.currency
    )
    if state != "captured":
        logger.error("Webhook doesn't match payment %s", payment.id)
        return
    try:
        _settle(payment, paid["id"])
    except OrderClosed:
        logger.error("Webhook for a closed order, payment %s", payment.id)


@transaction.atomic
def _settle(unlocked: Payment, payment_id: str) -> User:
    """Mark the order paid and add a year of Pro, once however often it's called.
    Only for payments the provider has confirmed. Raises `OrderClosed`."""
    # Calls for the same order wait here and take turns.
    payment = Payment.objects.select_for_update().get(pk=unlocked.pk)
    # Read again under a lock, so two orders paid at once both add their year.
    buyer = User.objects.select_for_update(no_key=True).get(pk=payment.user_id)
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
