from typing import Protocol


class PaymentProvider(Protocol):
    """Who takes the payment. The mock now; Razorpay's test mode in step 37."""

    name: str

    def create_order(self, amount_paise: int, currency: str) -> str:
        """Open an order with the provider and return its order id."""
        ...

    def verify_signature(self, order_id: str, payment_id: str, signature: str) -> bool:
        """Whether the provider really signed this payment for this order."""
        ...
