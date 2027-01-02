"""Buying Pro. Each function takes the user, so a payment is always their own."""

from accounts.models import User
from billing.models import Payment
from billing.plans import pro_plan
from billing.providers import get_payment_provider


class AlreadyPro(Exception):
    """The user has Pro, so there is nothing to buy yet."""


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
