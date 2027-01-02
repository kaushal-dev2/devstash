import uuid

from django.conf import settings
from django.db import models


class Payment(models.Model):
    """One attempt to buy Pro: an order, and the payment that settled it."""

    class Status(models.TextChoices):
        CREATED = "created", "Created"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="payments"
    )
    provider = models.CharField(max_length=20, help_text="mock or razorpay.")
    provider_order_id = models.CharField(max_length=100, unique=True)
    provider_payment_id = models.CharField(
        max_length=100, blank=True, help_text="Empty until it is paid."
    )
    # Whole paise, fixed when the order is made: a later price change can't alter it.
    amount_paise = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="INR")
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.CREATED
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.provider_order_id} ({self.status})"
