"""The data step of accounts.0002, which lowercases emails before the constraint."""

import importlib
from types import SimpleNamespace
from typing import Any

import pytest
from django.apps import apps

from accounts.models import User

migration = importlib.import_module("accounts.migrations.0002_lowercase_email_unique")


def test_lowercases_the_emails_already_stored(db: None) -> None:
    user = User.objects.create_user("mixed@example.com", "a-strong-test-password-42")
    User.objects.filter(pk=user.pk).update(email="Mixed@Example.COM")  # skips save()

    migration.lowercase_emails(apps, None)

    user.refresh_from_db()
    assert user.email == "mixed@example.com"


def test_stops_when_two_users_differ_only_by_case() -> None:
    # The constraint makes this impossible to store now, so fake the table.
    rows = [SimpleNamespace(email="Ana@x.com"), SimpleNamespace(email="ana@x.com")]
    objects = SimpleNamespace(only=lambda *fields: rows, bulk_update=lambda *a: None)
    fake_apps: Any = SimpleNamespace(
        get_model=lambda *a: SimpleNamespace(objects=objects)
    )

    with pytest.raises(RuntimeError, match="ana@x.com"):
        migration.lowercase_emails(fake_apps, None)
