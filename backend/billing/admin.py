from django.contrib import admin
from django.http import HttpRequest

from billing.models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    """A record of what happened, so it can't be added or edited. Deleting stays
    allowed: otherwise the admin would refuse to delete a user who has payments."""

    list_display = (
        "provider_order_id",
        "user",
        "provider",
        "amount_paise",
        "status",
        "created_at",
    )
    list_filter = ("status", "provider")
    search_fields = ("provider_order_id", "provider_payment_id", "user__email")
    list_select_related = ("user",)

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(
        self, request: HttpRequest, obj: Payment | None = None
    ) -> bool:
        return False
