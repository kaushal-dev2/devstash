from rest_framework import serializers

from billing.plans import PLAN_IDS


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
