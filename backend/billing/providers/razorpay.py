import json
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
# What we use of a payment. The rest holds the payer's email and phone.
PAYMENT_FIELDS = ("id", "order_id", "amount", "currency", "status")


class InvalidWebhook(Exception):
    """Not a message from Razorpay, or not one we can read."""


class RazorpayPaymentProvider:
    """Razorpay's API with test keys (docs/razorpay-plan.md)."""

    name = "razorpay"

    def __init__(self, key_id: str, key_secret: str, webhook_secret: str) -> None:
        self.key_id = key_id
        self._webhook_secret = webhook_secret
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
            fields=("id",),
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
        payment = self._call(
            self._client.payment.fetch, payment_id, fields=PAYMENT_FIELDS
        )
        return self.state_of(payment, order_id, amount_paise, currency)

    @staticmethod
    def state_of(
        payment: dict[str, Any], order_id: str, amount_paise: int, currency: str
    ) -> PaymentState:
        """Judge a payment as Razorpay describes it, in an answer or a webhook."""
        expected = (order_id, amount_paise, currency)
        if (payment["order_id"], payment["amount"], payment["currency"]) != expected:
            return "invalid"
        if payment["status"] in ("captured", "authorized"):
            return payment["status"]
        return "invalid"

    def read_webhook(self, body: bytes, signature: str) -> dict[str, Any] | None:
        """The payment in an `order.paid` message, or None for any other event. The
        signature covers the raw body, so it's checked before anything is read.
        Raises `InvalidWebhook`, or `PaymentsUnavailable` without our secret."""
        if not self._webhook_secret:
            logger.error("RAZORPAY_WEBHOOK_SECRET is not set; webhook refused")
            raise PaymentsUnavailable
        try:
            text = body.decode()
            self._client.utility.verify_webhook_signature(
                text, signature, self._webhook_secret
            )
            message = json.loads(text)
            if message["event"] != "order.paid":
                return None
            payment = message["payload"]["payment"]["entity"]
            return {field: payment[field] for field in PAYMENT_FIELDS}
        # ValueError covers text that isn't UTF-8 or JSON. `from None`: the original
        # error can quote the message, which holds the payer's email and phone.
        except (SignatureVerificationError, TypeError, ValueError, KeyError):
            raise InvalidWebhook from None

    def _call(
        self, method: Callable[..., Any], argument: Any, fields: tuple[str, ...]
    ) -> dict[str, Any]:
        """Call the API with a time limit and keep only `fields` of its answer. Turns
        every way it can fail into one error."""
        try:
            answer = method(argument, timeout=TIMEOUT_SECONDS)
            return {field: answer[field] for field in fields}
        except (
            requests.RequestException,
            BadRequestError,
            GatewayError,
            ServerError,
            # An answer in a shape that we, or the package, didn't expect.
            KeyError,
            TypeError,
        ) as error:
            logger.warning("Razorpay failed: %s: %s", type(error).__name__, error)
            raise PaymentsUnavailable from error
