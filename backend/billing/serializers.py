from rest_framework import serializers

from billing.models import Payment
from billing.plans import PLAN_IDS
from billing.providers import get_payment_provider


class PlanSerializer(serializers.Serializer):
    id = serializers.ChoiceField(choices=PLAN_IDS)
    name = serializers.CharField()
    price_paise = serializers.IntegerField()
    currency = serializers.CharField()
    duration_days = serializers.IntegerField(
        allow_null=True, help_text="Null: the plan never ends."
    )
    item_limit = serializers.IntegerField(
        allow_null=True, help_text="Null: unlimited. Files and images don't count."
    )
    collection_limit = serializers.IntegerField(
        allow_null=True, help_text="Null: unlimited."
    )


class OrderSerializer(serializers.Serializer):
    """What the browser needs to open the checkout."""

    provider = serializers.CharField()
    order_id = serializers.CharField(source="provider_order_id")
    amount_paise = serializers.IntegerField()
    currency = serializers.CharField()
    key_id = serializers.SerializerMethodField(
        help_text="Razorpay's public key; null for the mock."
    )

    def get_key_id(self, payment: Payment) -> str | None:
        return get_payment_provider().key_id


class MockPaySerializer(serializers.Serializer):
    order_id = serializers.CharField(max_length=100)
    outcome = serializers.ChoiceField(choices=["success", "failure"])


class MockPayResultSerializer(serializers.Serializer):
    """What a real checkout would hand the browser. Both null on a failure."""

    payment_id = serializers.CharField(allow_null=True)
    signature = serializers.CharField(allow_null=True)


class VerifySerializer(serializers.Serializer):
    order_id = serializers.CharField(max_length=100)
    payment_id = serializers.CharField(max_length=100)
    signature = serializers.CharField(max_length=200)
