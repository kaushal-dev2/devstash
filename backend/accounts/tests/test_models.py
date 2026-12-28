from datetime import timedelta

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
