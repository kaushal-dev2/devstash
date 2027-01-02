import secrets

from django.utils.crypto import constant_time_compare, salted_hmac

from billing.providers.base import PaymentState


class MockPaymentProvider:
    """Simulates payments: no account, no money. It signs as Razorpay does, a hex
    HMAC-SHA256 of `order_id|payment_id`, so verifying works the same for both."""

    name = "mock"
    key_id = None

    def create_order(self, amount_paise: int, currency: str, receipt: str) -> str:
        return f"order_mock_{secrets.token_hex(12)}"

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        return constant_time_compare(self._sign(order_id, payment_id), signature)

    def payment_state(
        self, payment_id: str, order_id: str, amount_paise: int, currency: str
    ) -> PaymentState:
        return "captured"  # its payments have only one step

    def pay(self, order_id: str) -> tuple[str, str]:
        """Play the bank: a successful payment's id and its signature."""
        payment_id = f"pay_mock_{secrets.token_hex(12)}"
        return payment_id, self._sign(order_id, payment_id)

    def _sign(self, order_id: str, payment_id: str) -> str:
        # The key is derived from SECRET_KEY, so the mock needs no secret of its own.
        message = f"{order_id}|{payment_id}"
        digest = salted_hmac("billing.mock", message, algorithm="sha256")
        return digest.hexdigest()
