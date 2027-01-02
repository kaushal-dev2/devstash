"""The payment admin: look and delete, never add or edit."""

from collections.abc import Callable

from django.urls import reverse
from rest_framework.test import APIClient

from accounts.models import User
from billing.models import Payment


def test_payments_can_be_seen_and_deleted_but_not_changed(
    user: User, client_for: Callable[[User], APIClient]
) -> None:
    payment = Payment.objects.create(
        user=user, provider="mock", provider_order_id="order_1", amount_paise=100_000
    )
    admin = client_for(User.objects.create_superuser("admin@example.com"))
    page = reverse("admin:billing_payment_change", args=[payment.pk])

    listed = admin.get(reverse("admin:billing_payment_changelist"))
    assert "order_1" in listed.content.decode()
    assert admin.get(page).status_code == 200
    assert admin.post(page, {"status": "paid"}).status_code == 403
    assert admin.get(reverse("admin:billing_payment_add")).status_code == 403
    payment.refresh_from_db()
    assert payment.status == Payment.Status.CREATED

    # Deleting a user who has payments works too.
    url = reverse("admin:accounts_user_delete", args=[user.pk])
    assert admin.post(url, {"post": "yes"}).status_code == 302
    assert not Payment.objects.exists()
