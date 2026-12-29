"""`manage.py delete_e2e_users`."""

from io import StringIO

import pytest
from django.core.management import call_command

from accounts.models import User
from stash.models import Item, ItemType

pytestmark = pytest.mark.django_db


def run() -> str:
    out = StringIO()
    call_command("delete_e2e_users", stdout=out)
    return out.getvalue()


def make_user(email: str) -> User:
    return User.objects.create_user(email=email, password="unused-pw-42")


class TestDeleteE2EUsers:
    def test_deletes_matching_users_and_what_they_own(self) -> None:
        user = make_user("e2e-1a2b3c4d@example.com")
        make_user("e2e-0123456789abcdef0123456789abcdef@example.com")
        Item.objects.create(
            user=user,
            title="Left over",
            content="x",
            content_type=Item.ContentType.TEXT,
            item_type=ItemType.objects.get(name="snippet", user__isnull=True),
        )

        output = run()

        assert not User.objects.filter(email__startswith="e2e-").exists()
        assert not Item.objects.filter(title="Left over").exists()
        assert "Deleted 2 E2E user(s)." in output

    @pytest.mark.parametrize(
        "email",
        [
            "e2e-1a2b3c4d@example.org",
            "me-e2e-1a2b3c4d@example.com",
            "e2e-1a2b3c4d@example.com.evil.test",
            "e2e-not-hex-at-all@example.com",
            "e2e-1a2b@example.com",
            "ana@example.com",
        ],
    )
    def test_leaves_look_alikes_alone(self, email: str) -> None:
        make_user(email)

        output = run()

        assert User.objects.filter(email=email).exists()
        assert "Deleted 0 E2E user(s)." in output
