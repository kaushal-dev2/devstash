from datetime import timedelta

import pytest
from django.db import IntegrityError, transaction
from django.test import Client
from django.utils import timezone

from accounts.models import User


def test_is_pro_is_false_without_a_date(user: User) -> None:
    assert user.pro_until is None
    assert user.is_pro is False


def test_is_pro_is_true_while_the_date_is_in_the_future(user: User) -> None:
    user.pro_until = timezone.now() + timedelta(days=30)

    assert user.is_pro is True


def test_is_pro_is_false_after_the_date_has_passed(user: User) -> None:
    user.pro_until = timezone.now() - timedelta(seconds=1)

    assert user.is_pro is False


def test_new_users_start_with_empty_editor_preferences(user: User) -> None:
    assert user.editor_preferences == {}


def test_str_is_the_email(user: User) -> None:
    assert str(user) == "user@example.com"


def test_save_stores_the_email_lowercase_and_trimmed(db: None) -> None:
    user = User.objects.create_user("  Ana@Example.COM ", "a-strong-test-password-42")

    user.refresh_from_db()
    assert user.email == "ana@example.com"


def test_the_database_refuses_a_case_variant_even_without_save(user: User) -> None:
    # bulk_create skips save(), so only the Lower("email") constraint stops it.
    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.bulk_create([User(email="USER@example.com")])


def test_the_admin_login_ignores_the_email_case(db: None) -> None:
    User.objects.create_superuser("admin@example.com", "a-strong-test-password-42")

    response = Client().post(
        "/admin/login/?next=/admin/",
        {"username": "Admin@Example.COM", "password": "a-strong-test-password-42"},
    )

    assert response.status_code == 302
    assert response["Location"] == "/admin/"
