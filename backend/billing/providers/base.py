from typing import Literal, Protocol

# captured: the money was taken. authorized: only reserved so far, so wait.
# invalid: it failed, or it isn't a payment of this amount for this order.
PaymentState = Literal["captured", "authorized", "invalid"]


class PaymentsUnavailable(Exception):
    """The provider couldn't be reached, or refused the request."""


class PaymentProvider(Protocol):
    """Who takes the payment: the mock, or Razorpay in test mode."""

    name: str
    key_id: str | None  # public: the browser needs it to open Razorpay's checkout

    def create_order(self, amount_paise: int, currency: str, receipt: str) -> str:
        """Open an order with the provider and return its order id. `receipt` is our
        payment's id. Raises `PaymentsUnavailable`."""
        ...

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        """Whether the provider really signed this payment for this order."""
        ...

    def payment_state(
        self, payment_id: str, order_id: str, amount_paise: int, currency: str
    ) -> PaymentState:
        """Ask the provider how the payment stands. Raises `PaymentsUnavailable`."""
        ...
