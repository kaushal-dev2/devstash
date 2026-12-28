"""Tests for `manage.py seed_demo`."""

from io import StringIO
from typing import Any

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from accounts.models import User
from stash.models import Collection, Item, ItemType, Tag

pytestmark = pytest.mark.django_db

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "a-long-demo-test-password-7"  # a test value, never used for real


@pytest.fixture(autouse=True)
def debug_on(settings: Any) -> None:
    """Tests always run with DEBUG off, which the production guard refuses."""
    settings.DEBUG = True


def seed(**options: Any) -> str:
    """Run the command and return what it printed."""
    out = StringIO()
    call_command("seed_demo", stdout=out, **options)
    return out.getvalue()


def demo_user() -> User:
    return User.objects.get(email=DEMO_EMAIL)


class TestDemoUser:
    def test_is_created_as_a_plain_user_who_cannot_sign_in(self) -> None:
        seed()

        user = demo_user()
        assert (user.first_name, user.last_name) == ("Demo", "User")
        assert not user.is_staff
        assert not user.is_superuser
        assert not user.is_pro
        assert not user.has_usable_password()

    def test_password_option_sets_a_password_that_works(self) -> None:
        seed(password=DEMO_PASSWORD)

        assert demo_user().check_password(DEMO_PASSWORD)

    def test_a_weak_password_is_refused(self) -> None:
        with pytest.raises(CommandError, match="Password refused"):
            seed(password="12345678")

        assert not User.objects.filter(email=DEMO_EMAIL).exists()

    def test_a_rerun_without_password_keeps_the_password(self) -> None:
        seed(password=DEMO_PASSWORD)
        seed()

        assert demo_user().check_password(DEMO_PASSWORD)

    def test_a_rerun_resets_staff_and_pro(self) -> None:
        seed()
        User.objects.filter(email=DEMO_EMAIL).update(is_staff=True, first_name="X")

        seed()

        assert not demo_user().is_staff
        assert demo_user().first_name == "Demo"


class TestCollections:
    def test_the_5_collections_are_created(self) -> None:
        seed()

        collections = Collection.objects.filter(user=demo_user()).order_by("name")
        actual = [
            (
                c.name,
                c.default_type.name if c.default_type else None,
                c.is_favorite,
            )
            for c in collections
        ]
        assert actual == [
            ("AI Workflows", "prompt", True),
            ("Design Resources", "link", False),
            ("DevOps", None, False),
            ("React Patterns", "snippet", True),
            ("Terminal Commands", "command", False),
        ]
        assert collections.get(name="DevOps").description == (
            "Infrastructure and deployment resources"
        )

    def test_the_default_types_are_the_system_types(self) -> None:
        seed()

        default_types = ItemType.objects.filter(default_for_collections__isnull=False)
        assert all(t.user is None for t in default_types)


class TestRerun:
    def test_a_rerun_gives_the_same_data_without_duplicates(self) -> None:
        seed()
        seed()

        assert User.objects.filter(email=DEMO_EMAIL).count() == 1
        assert Collection.objects.filter(user=demo_user()).count() == 5

    def test_a_rerun_removes_what_was_added_in_between(self) -> None:
        seed()
        user = demo_user()
        custom = ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=user
        )
        Collection.objects.create(user=user, name="Extra")
        Tag.objects.create(user=user, name="extra")
        Item.objects.create(
            user=user, title="Extra", content_type="TEXT", item_type=custom
        )

        seed()

        assert not Collection.objects.filter(user=user, name="Extra").exists()
        assert not Tag.objects.filter(user=user).exists()
        assert not Item.objects.filter(user=user).exists()
        assert not ItemType.objects.filter(user=user).exists()

    def test_other_users_and_system_types_are_untouched(self, other_user: User) -> None:
        Collection.objects.create(user=other_user, name="Mine")
        Tag.objects.create(user=other_user, name="mine")

        seed()
        seed()

        assert Collection.objects.filter(user=other_user).count() == 1
        assert Tag.objects.filter(user=other_user).count() == 1
        assert ItemType.objects.filter(user__isnull=True).count() == 7


class TestGuards:
    def test_refuses_when_debug_is_off(self, settings: Any) -> None:
        settings.DEBUG = False

        with pytest.raises(CommandError, match="--allow-production"):
            seed()

        assert not User.objects.filter(email=DEMO_EMAIL).exists()

    def test_allow_production_runs_when_debug_is_off(self, settings: Any) -> None:
        settings.DEBUG = False

        seed(allow_production=True)

        assert User.objects.filter(email=DEMO_EMAIL).exists()

    def test_refuses_when_system_types_are_missing(self) -> None:
        ItemType.objects.filter(user__isnull=True).delete()

        with pytest.raises(CommandError, match="Run `python manage.py migrate`"):
            seed()


def test_prints_a_summary() -> None:
    output = seed()

    assert "Seeded demo@example.com: 5 collections, 0 items, 0 tags." in output
