from rest_framework import serializers

from billing.plans import PLAN_IDS


class UsageCountSerializer(serializers.Serializer):
    used = serializers.IntegerField()
    limit = serializers.IntegerField(allow_null=True, help_text="Null: unlimited.")


class UsageSerializer(serializers.Serializer):
    items = UsageCountSerializer(help_text="Files and images don't count.")
    collections = UsageCountSerializer()


class MeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    plan = serializers.ChoiceField(choices=PLAN_IDS)
    pro_until = serializers.DateTimeField(
        allow_null=True, help_text="Kept after it has passed; `plan` is what counts."
    )
    usage = UsageSerializer()
