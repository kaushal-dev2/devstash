"""`manage.py delete_e2e_users`: remove the throwaway users Playwright signs up."""

from typing import Any

from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import User

# Only the exact shape the E2E helper creates (`e2e-<hex>@example.com`), so no real
# account can match. example.com is reserved and never receives mail.
E2E_EMAIL_REGEX = r"^e2e-[0-9a-f]{8,32}@example\.com$"


class Command(BaseCommand):
    help = (
        "Delete users whose email is exactly e2e-<hex>@example.com, the accounts "
        "the Playwright tests sign up, with everything they own."
    )

    def handle(self, *args: Any, **options: Any) -> None:
        with transaction.atomic():
            users = User.objects.filter(email__regex=E2E_EMAIL_REGEX)
            count = users.count()
            users.delete()
        self.stdout.write(f"Deleted {count} E2E user(s).")
