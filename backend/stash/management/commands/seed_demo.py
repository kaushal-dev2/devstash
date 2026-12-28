"""`manage.py seed_demo`: (re)create the demo user and DevStash's demo content."""

from argparse import ArgumentParser
from typing import Any

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import User
from stash.demo_data import DEMO_COLLECTIONS, DEMO_USER
from stash.models import Collection, Item, ItemType, Tag


class Command(BaseCommand):
    help = (
        "Create the demo user with DevStash's demo collections and items. "
        "Rerunning replaces the demo user's data; nobody else's is touched."
    )

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            "--password",
            help="Set the demo user's password. Without it, a new demo user "
            "can't sign in and an existing one keeps their password.",
        )
        parser.add_argument(
            "--allow-production",
            action="store_true",
            help="Run even though DEBUG is off.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        if not settings.DEBUG and not options["allow_production"]:
            raise CommandError(
                "DEBUG is off, so this may be production. "
                "Pass --allow-production to seed anyway."
            )
        password: str | None = options["password"]
        if password is not None:
            check_password_rules(password)
        types = get_system_types()

        # One transaction: if anything fails, the old demo data stays as it was.
        with transaction.atomic():
            user = get_demo_user(password)
            clear_demo_data(user)
            collections = create_collections(user, types)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {user.email}: {len(collections)} collections, "
                f"{user.items.count()} items, {user.tags.count()} tags."
            )
        )


def check_password_rules(password: str) -> None:
    """Apply the project's password rules, as the admin does."""
    demo_user = User(**DEMO_USER)  # unsaved: only for the "too similar" rule
    try:
        validate_password(password, demo_user)
    except ValidationError as error:
        raise CommandError("Password refused: " + " ".join(error.messages)) from error


def get_system_types() -> dict[str, ItemType]:
    """The system types the demo data uses, by name."""
    needed = {c["default_type"] for c in DEMO_COLLECTIONS if c["default_type"]}
    types = {
        t.name: t for t in ItemType.objects.filter(user__isnull=True, name__in=needed)
    }
    if set(types) != needed:
        raise CommandError(
            "System item types are missing. Run `python manage.py migrate` first."
        )
    return types


def get_demo_user(password: str | None) -> User:
    """Create the demo user if needed, and reset what a rerun should reset."""
    user = User.objects.filter(email=DEMO_USER["email"]).first()
    if user is None:
        user = User.objects.create_user(DEMO_USER["email"])  # unusable password
    user.first_name = DEMO_USER["first_name"]
    user.last_name = DEMO_USER["last_name"]
    user.is_staff = False
    user.is_superuser = False
    user.pro_until = None
    if password is not None:
        user.set_password(password)
    user.full_clean()
    user.save()
    return user


def clear_demo_data(user: User) -> None:
    """Delete the demo user's data. Items go first: their types are protected."""
    Item.objects.filter(user=user).delete()
    Collection.objects.filter(user=user).delete()
    Tag.objects.filter(user=user).delete()
    ItemType.objects.filter(user=user).delete()


def create_collections(user: User, types: dict[str, ItemType]) -> dict[str, Collection]:
    """Create the demo collections, by name."""
    collections = {}
    for data in DEMO_COLLECTIONS:
        default_type = data["default_type"]
        collection = Collection(
            user=user,
            name=data["name"],
            description=data["description"],
            default_type=types[default_type] if default_type else None,
            is_favorite=data["is_favorite"],
        )
        collection.full_clean()
        collection.save()
        collections[collection.name] = collection
    return collections
