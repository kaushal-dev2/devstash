"""`manage.py seed_demo`: (re)create the demo user and DevStash's demo content."""

from argparse import ArgumentParser
from collections.abc import Sequence
from datetime import timedelta
from typing import Any

from allauth.account.models import EmailAddress
from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from stash.demo_data import DEMO_COLLECTIONS, DEMO_ITEMS, DEMO_USER, DemoItem
from stash.models import Collection, Item, ItemCollection, ItemType, Tag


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
            tags = create_tags(user)
            create_items(user, types, collections, tags)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {user.email}: {len(collections)} collections, "
                f"{user.items.count()} items, {len(tags)} tags."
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
    needed |= {item["type"] for item in DEMO_ITEMS}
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
    mark_email_verified(user)
    return user


def mark_email_verified(user: User) -> None:
    """So the demo user can sign in while email verification is required."""
    address, _ = EmailAddress.objects.get_or_create(user=user, email=user.email)
    address.verified = True
    address.primary = True
    address.save()


def clear_demo_data(user: User) -> None:
    """Delete the demo user's data. Items go first: their types are protected."""
    Item.all_objects.filter(user=user).delete()
    Collection.objects.filter(user=user).delete()
    Tag.objects.filter(user=user).delete()
    ItemType.objects.filter(user=user).delete()


# The create functions validate each object, then save them in bulk. The
# validation skips the checks that would each cost a query and can't fail here:
# that linked rows exist (they were just read or created), that the random UUID
# ids are new, and the unique rules (the demo user's data was just cleared, and
# the data has no duplicates).
# Without that, a run makes about 100 round trips to the database.


def create_collections(user: User, types: dict[str, ItemType]) -> dict[str, Collection]:
    """Create the demo collections, by name."""
    collections = []
    for data in DEMO_COLLECTIONS:
        default_type = data["default_type"]
        collection = Collection(
            user=user,
            name=data["name"],
            description=data["description"],
            default_type=types[default_type] if default_type else None,
            is_favorite=data["is_favorite"],
        )
        collection.full_clean(exclude=["user", "default_type"], validate_unique=False)
        collections.append(collection)
    Collection.objects.bulk_create(collections)
    keep_creation_order(collections)
    return {collection.name: collection for collection in collections}


def create_tags(user: User) -> dict[str, Tag]:
    """Create each tag the demo items use, once, by name."""
    names = sorted({name for item in DEMO_ITEMS for name in item["tags"]})
    tags = [Tag(user=user, name=name) for name in names]
    for tag in tags:
        tag.full_clean(exclude=["user"], validate_constraints=False)
    Tag.objects.bulk_create(tags)
    return {tag.name: tag for tag in tags}


def create_items(
    user: User,
    types: dict[str, ItemType],
    collections: dict[str, Collection],
    tags: dict[str, Tag],
) -> None:
    """Create the demo items, each with its tags and its one collection."""
    items = [build_item(user, types, data) for data in DEMO_ITEMS]
    Item.objects.bulk_create(items)
    keep_creation_order(items)

    tag_links = [
        Item.tags.through(item=item, tag=tags[name])
        for item, data in zip(items, DEMO_ITEMS, strict=True)
        for name in data["tags"]
    ]
    Item.tags.through.objects.bulk_create(tag_links)
    ItemCollection.objects.bulk_create(
        ItemCollection(item=item, collection=collections[data["collection"]])
        for item, data in zip(items, DEMO_ITEMS, strict=True)
    )


def build_item(user: User, types: dict[str, ItemType], data: DemoItem) -> Item:
    """An unsaved, validated demo item."""
    item = Item(
        user=user,
        title=data["title"],
        item_type=types[data["type"]],
        # DevStash's demo items are text or links; files come with step 30.
        content_type=(
            Item.ContentType.URL if data["type"] == "link" else Item.ContentType.TEXT
        ),
        description=data["description"],
        content=data["content"],
        url=data["url"],
        language=data["language"],
        is_pinned=data["is_pinned"],
        is_favorite=data["is_favorite"],
    )
    item.full_clean(exclude=["user", "item_type"], validate_unique=False)
    return item


def keep_creation_order(objects: Sequence[Collection] | Sequence[Item]) -> None:
    """Space the rows' timestamps 1 ms apart, in the order they were created.

    bulk_create gives every row the same time, so "newest first" lists would
    come back in random order. bulk_update writes the times in one query and,
    unlike save(), doesn't overwrite updated_at with the current time.
    """
    if not objects:
        return
    start = timezone.now()
    for position, obj in enumerate(objects):
        obj.created_at = obj.updated_at = start + timedelta(milliseconds=position)
    type(objects[0]).objects.bulk_update(objects, ["created_at", "updated_at"])
