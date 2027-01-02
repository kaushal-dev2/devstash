import logging
from collections.abc import Callable
from typing import Any

import razorpay
import requests
from razorpay.errors import (
    BadRequestError,
    GatewayError,
    ServerError,
    SignatureVerificationError,
)

from billing.providers.base import PaymentState, PaymentsUnavailable

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 10  # the package has no limit of its own


class RazorpayPaymentProvider:
    """Razorpay's API with test keys (docs/razorpay-plan.md)."""

    name = "razorpay"

    def __init__(self, key_id: str, key_secret: str) -> None:
        self.key_id = key_id
        self._client = razorpay.Client(auth=(key_id, key_secret))

    def create_order(self, amount_paise: int, currency: str, receipt: str) -> str:
        order = self._call(
            self._client.order.create,
            {
                "amount": amount_paise,
                "currency": currency,
                "receipt": receipt,
                # Take the money at once, whatever the dashboard's setting says.
                "payment": {
                    "capture": "automatic",
                    "capture_options": {
                        "automatic_expiry_period": 12,  # minutes; the minimum
                        "refund_speed": "normal",
                    },
                },
            },
        )
        return order["id"]

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        try:
            return self._client.utility.verify_payment_signature(
                {
                    "razorpay_order_id": order_id,
                    "razorpay_payment_id": payment_id,
                    "razorpay_signature": signature,
                }
            )
        # TypeError: the package can't compare a signature with non-ASCII characters.
        except (SignatureVerificationError, TypeError):
            return False

    def payment_state(
        self, payment_id: str, order_id: str, amount_paise: int, currency: str
    ) -> PaymentState:
        payment = self._call(self._client.payment.fetch, payment_id)
        expected = (order_id, amount_paise, currency)
        if (payment["order_id"], payment["amount"], payment["currency"]) != expected:
            return "invalid"
        if payment["status"] in ("captured", "authorized"):
            return payment["status"]
        return "invalid"

    def _call(self, method: Callable[..., Any], argument: Any) -> dict[str, Any]:
        """Call the API with a time limit, and turn every way it can fail into one."""
        try:
            return method(argument, timeout=TIMEOUT_SECONDS)
        except (
            requests.RequestException,
            BadRequestError,
            GatewayError,
            ServerError,
        ) as error:
            logger.warning("Razorpay failed: %s: %s", type(error).__name__, error)
            raise PaymentsUnavailable from error
