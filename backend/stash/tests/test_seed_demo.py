"""Tests for `manage.py seed_demo`."""

from io import StringIO
from typing import Any

import pytest
from allauth.account.models import EmailAddress
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db.models import Count, QuerySet

from accounts.models import User
from stash.demo_data import DEMO_COLLECTIONS, DEMO_ITEMS
from stash.management.commands.seed_demo import keep_creation_order
from stash.models import Collection, Item, ItemCollection, ItemType, Tag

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


class TestDemoEmail:
    def test_is_verified_and_primary(self) -> None:
        seed()

        address = EmailAddress.objects.get(user=demo_user())
        assert (address.email, address.verified, address.primary) == (
            DEMO_EMAIL,
            True,
            True,
        )

    def test_a_rerun_keeps_one_verified_address(self) -> None:
        seed()
        EmailAddress.objects.filter(user=demo_user()).update(verified=False)

        seed()

        assert EmailAddress.objects.filter(user=demo_user(), verified=True).count() == 1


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


def demo_items() -> QuerySet[Item]:
    return Item.objects.filter(user__email=DEMO_EMAIL)


class TestItems:
    def test_18_items_each_in_exactly_one_collection(self) -> None:
        seed()

        items = demo_items().annotate(links=Count("collections"))
        assert items.count() == 18
        assert {item.links for item in items} == {1}

    @pytest.mark.parametrize(
        ("collection", "titles"),
        [
            (
                "React Patterns",
                {
                    "useDebounce Hook",
                    "useLocalStorage Hook",
                    "Compound Component Pattern",
                },
            ),
            (
                "DevOps",
                {
                    "Docker Compose - Node.js + PostgreSQL",
                    "Deploy to Production",
                    "Docker Documentation",
                    "GitHub Actions Documentation",
                },
            ),
            (
                "Design Resources",
                {
                    "Tailwind CSS Documentation",
                    "shadcn/ui Components",
                    "Radix UI Primitives",
                    "Lucide Icons",
                },
            ),
        ],
    )
    def test_collections_hold_the_right_items(
        self, collection: str, titles: set[str]
    ) -> None:
        seed()

        stored = Collection.objects.get(user=demo_user(), name=collection)
        assert set(stored.items.values_list("title", flat=True)) == titles

    def test_item_counts_per_collection(self) -> None:
        seed()

        counts = dict(
            Collection.objects.filter(user=demo_user())
            .annotate(n=Count("items"))
            .values_list("name", "n")
        )
        assert counts == {
            "React Patterns": 3,
            "AI Workflows": 3,
            "DevOps": 4,
            "Terminal Commands": 4,
            "Design Resources": 4,
        }

    def test_pins_and_favourites(self) -> None:
        seed()

        pinned = demo_items().filter(is_pinned=True)
        favourites = demo_items().filter(is_favorite=True)
        assert set(pinned.values_list("title", flat=True)) == {
            "useDebounce Hook",
            "Git Undo Last Commit (Keep Changes)",
        }
        assert set(favourites.values_list("title", flat=True)) == {
            "Code Review Assistant",
            "Tailwind CSS Documentation",
        }

    def test_links_have_a_url_and_the_rest_have_content(self) -> None:
        seed()

        for item in demo_items().select_related("item_type"):
            if item.item_type.name == "link":
                assert item.content_type == Item.ContentType.URL
                assert item.url.startswith("https://")
                assert item.content == ""
            else:
                assert item.content_type == Item.ContentType.TEXT
                assert item.content
                assert item.url == ""

    def test_types_and_languages(self) -> None:
        seed()

        types = dict(
            demo_items()
            .values("item_type__name")
            .annotate(n=Count("id"))
            .values_list("item_type__name", "n")
        )
        assert types == {"snippet": 4, "prompt": 3, "command": 5, "link": 6}
        languages = dict(
            demo_items().exclude(language="").values_list("title", "language")
        )
        assert languages == {
            "useDebounce Hook": "typescript",
            "useLocalStorage Hook": "typescript",
            "Compound Component Pattern": "typescript",
            "Docker Compose - Node.js + PostgreSQL": "yaml",
        }

    def test_snippet_content_keeps_its_line_breaks(self) -> None:
        seed()

        snippet = demo_items().get(title="useDebounce Hook")
        assert snippet.content.startswith(
            "import { useState, useEffect } from 'react';\n\n"
        )
        assert snippet.content.endswith("  return debouncedValue;\n}")

    @pytest.mark.parametrize(
        ("title", "tags"),
        [
            ("useDebounce Hook", ["hooks", "react"]),
            ("shadcn/ui Components", ["react", "ui"]),
            ("Lucide Icons", ["icons"]),
        ],
    )
    def test_sample_tags(self, title: str, tags: list[str]) -> None:
        seed()

        item = demo_items().get(title=title)
        assert list(item.tags.values_list("name", flat=True)) == tags

    def test_newest_first_is_the_reverse_of_the_demo_data(self) -> None:
        seed()

        newest_first = list(demo_items().values_list("title", flat=True))
        assert newest_first == [item["title"] for item in reversed(DEMO_ITEMS)]
        collections = Collection.objects.filter(user=demo_user())
        assert list(collections.values_list("name", flat=True)) == [
            c["name"] for c in reversed(DEMO_COLLECTIONS)
        ]

    def test_every_stored_item_and_tag_is_valid(self) -> None:
        seed()

        for item in demo_items():
            item.full_clean()
        for tag in Tag.objects.filter(user=demo_user()):
            tag.full_clean()


class TestRerun:
    def test_a_rerun_gives_the_same_data_without_duplicates(self) -> None:
        seed()
        seed()

        user = demo_user()
        assert User.objects.filter(email=DEMO_EMAIL).count() == 1
        assert Collection.objects.filter(user=user).count() == 5
        assert Item.objects.filter(user=user).count() == 18
        assert Tag.objects.filter(user=user).count() == 17
        assert ItemCollection.objects.filter(item__user=user).count() == 18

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
        assert not Tag.objects.filter(user=user, name="extra").exists()
        assert not Item.objects.filter(user=user, title="Extra").exists()
        assert not ItemType.objects.filter(user=user).exists()
        assert Item.objects.filter(user=user).count() == 18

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


def test_a_run_needs_few_queries(django_assert_max_num_queries: Any) -> None:
    """Bulk saves keep a run fast; one query per row made it take ~10 s on Neon."""
    seed()

    with django_assert_max_num_queries(30):
        seed()


def test_keep_creation_order_accepts_an_empty_list() -> None:
    keep_creation_order([])  # nothing to update, and no IndexError


def test_prints_a_summary() -> None:
    output = seed()

    assert "Seeded demo@example.com: 5 collections, 18 items, 17 tags." in output
