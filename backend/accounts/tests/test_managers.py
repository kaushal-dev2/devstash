import pytest

from accounts.models import User

pytestmark = pytest.mark.django_db


def test_create_user_uses_email_and_lowercases_all_of_it() -> None:
    user = User.objects.create_user("Dev@EXAMPLE.com", "a-strong-test-password-42")

    # The whole address, not only the domain: see User.save().
    assert user.email == "dev@example.com"
    assert user.get_username() == "dev@example.com"


def test_create_user_stores_the_password_hashed() -> None:
    user = User.objects.create_user("dev@example.com", "a-strong-test-password-42")

    assert user.password != "a-strong-test-password-42"
    assert user.check_password("a-strong-test-password-42")


def test_create_user_requires_an_email() -> None:
    with pytest.raises(ValueError, match="email"):
        User.objects.create_user("", "a-strong-test-password-42")


def test_create_user_without_a_password_gets_an_unusable_password() -> None:
    user = User.objects.create_user("github@example.com")

    assert not user.has_usable_password()


def test_create_user_is_not_staff_or_superuser() -> None:
    user = User.objects.create_user("dev@example.com", "a-strong-test-password-42")

    assert not user.is_staff
    assert not user.is_superuser
    assert user.is_active


def test_create_superuser_sets_staff_and_superuser() -> None:
    admin = User.objects.create_superuser("admin@example.com", "a-strong-pw-42")

    assert admin.is_staff
    assert admin.is_superuser


@pytest.mark.parametrize("flag", ["is_staff", "is_superuser"])
def test_create_superuser_refuses_when_a_flag_is_off(flag: str) -> None:
    with pytest.raises(ValueError, match=flag):
        User.objects.create_superuser("admin@example.com", "pw", **{flag: False})
