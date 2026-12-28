"""Tests for the stash models: constraints, validation and the system types."""

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from accounts.models import User
from stash.models import ItemType, Tag

# What the 0002_system_item_types data migration must create, in order.
EXPECTED_SYSTEM_TYPES = [
    ("snippet", "Code", "#3b82f6"),
    ("prompt", "Sparkles", "#8b5cf6"),
    ("command", "Terminal", "#f97316"),
    ("note", "StickyNote", "#fde047"),
    ("file", "File", "#6b7280"),
    ("image", "Image", "#ec4899"),
    ("link", "Link", "#10b981"),
]

pytestmark = pytest.mark.django_db


class TestSystemItemTypes:
    def test_data_migration_creates_the_7_system_types_in_order(self) -> None:
        system_types = ItemType.objects.filter(user__isnull=True)

        actual = [(t.name, t.icon, t.color) for t in system_types]
        assert actual == EXPECTED_SYSTEM_TYPES
        assert all(t.is_system for t in system_types)

    def test_a_second_system_type_with_the_same_name_is_refused(self) -> None:
        with pytest.raises(IntegrityError), transaction.atomic():
            ItemType.objects.create(
                name="snippet", icon="Code", color="#000000", is_system=True
            )

    def test_full_clean_explains_a_duplicate_system_name(self) -> None:
        duplicate = ItemType(name="snippet", icon="Code", color="#000000")

        with pytest.raises(ValidationError, match="system type with this name"):
            duplicate.full_clean()


class TestCustomItemTypes:
    def test_a_user_cannot_have_two_types_with_the_same_name(self, user: User) -> None:
        ItemType.objects.create(name="recipe", icon="Code", color="#123456", user=user)

        with pytest.raises(IntegrityError), transaction.atomic():
            ItemType.objects.create(
                name="recipe", icon="Code", color="#123456", user=user
            )

    def test_two_users_can_each_have_a_type_with_the_same_name(
        self, user: User, other_user: User
    ) -> None:
        ItemType.objects.create(name="recipe", icon="Code", color="#123456", user=user)
        ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=other_user
        )

        assert ItemType.objects.filter(name="recipe").count() == 2

    @pytest.mark.parametrize("color", ["blue", "#12345", "3b82f6", "#3b82fg"])
    def test_full_clean_rejects_a_colour_that_is_not_6_hex_digits(
        self, user: User, color: str
    ) -> None:
        item_type = ItemType(name="recipe", icon="Code", color=color, user=user)

        with pytest.raises(ValidationError) as error:
            item_type.full_clean()
        assert "color" in error.value.message_dict


class TestTags:
    def test_a_user_cannot_have_the_same_tag_twice(self, user: User) -> None:
        Tag.objects.create(name="react", user=user)

        with pytest.raises(IntegrityError), transaction.atomic():
            Tag.objects.create(name="react", user=user)

    def test_two_users_can_each_have_the_same_tag(
        self, user: User, other_user: User
    ) -> None:
        Tag.objects.create(name="react", user=user)
        Tag.objects.create(name="react", user=other_user)

        assert Tag.objects.filter(name="react").count() == 2

    def test_tags_are_ordered_by_name(self, user: User) -> None:
        for name in ["python", "django", "react"]:
            Tag.objects.create(name=name, user=user)

        assert list(user.tags.values_list("name", flat=True)) == [
            "django",
            "python",
            "react",
        ]


def test_str_is_the_name(user: User) -> None:
    assert str(ItemType.objects.get(name="snippet")) == "snippet"
    assert str(Tag.objects.create(name="react", user=user)) == "react"
