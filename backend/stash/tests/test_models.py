"""Tests for the stash models: constraints, validation and the system types."""

import uuid
from collections.abc import Callable

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError

from accounts.models import User
from stash.models import Collection, Item, ItemCollection, ItemType, Tag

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


MakeItem = Callable[..., Item]
MakeCollection = Callable[..., Collection]


class TestIds:
    def test_items_and_collections_get_uuid_ids(
        self, user: User, make_item: MakeItem, make_collection: MakeCollection
    ) -> None:
        assert isinstance(make_item(user).id, uuid.UUID)
        assert isinstance(make_collection(user).id, uuid.UUID)


class TestItemsInCollections:
    def test_an_item_added_to_a_collection_shows_on_both_sides(
        self, user: User, make_item: MakeItem, make_collection: MakeCollection
    ) -> None:
        item = make_item(user)
        collection = make_collection(user)

        item.collections.add(collection)

        assert list(collection.items.all()) == [item]
        assert list(item.collections.all()) == [collection]

    def test_an_item_can_be_in_a_collection_only_once(
        self, user: User, make_item: MakeItem, make_collection: MakeCollection
    ) -> None:
        item = make_item(user)
        collection = make_collection(user)
        ItemCollection.objects.create(item=item, collection=collection)

        with pytest.raises(IntegrityError), transaction.atomic():
            ItemCollection.objects.create(item=item, collection=collection)


class TestDeleteRules:
    def test_a_type_that_items_use_cannot_be_deleted(
        self, user: User, make_item: MakeItem, snippet_type: ItemType
    ) -> None:
        make_item(user)

        with pytest.raises(ProtectedError):
            snippet_type.delete()

    def test_deleting_a_collection_keeps_its_items(
        self, user: User, make_item: MakeItem, make_collection: MakeCollection
    ) -> None:
        item = make_item(user)
        collection = make_collection(user)
        item.collections.add(collection)

        collection.delete()

        assert Item.objects.filter(pk=item.pk).exists()
        assert not ItemCollection.objects.filter(item=item).exists()

    def test_deleting_a_default_type_clears_it_on_collections(
        self, user: User, make_collection: MakeCollection
    ) -> None:
        recipe = ItemType.objects.create(
            name="recipe", icon="Code", color="#123456", user=user
        )
        collection = make_collection(user, default_type=recipe)

        recipe.delete()

        collection.refresh_from_db()
        assert collection.default_type is None

    def test_deleting_a_user_deletes_only_their_data(
        self,
        user: User,
        other_user: User,
        make_item: MakeItem,
        make_collection: MakeCollection,
    ) -> None:
        for owner in (user, other_user):
            make_item(owner)
            make_collection(owner)
            Tag.objects.create(name="react", user=owner)
            ItemType.objects.create(
                name="recipe", icon="Code", color="#123456", user=owner
            )

        deleted_id = user.pk
        user.delete()

        for model in (Item, Collection, Tag, ItemType):
            assert not model.objects.filter(user_id=deleted_id).exists()
            assert model.objects.filter(user=other_user).count() == 1
        assert ItemType.objects.filter(user__isnull=True).count() == 7


class TestUrlValidation:
    @pytest.mark.parametrize(
        "url",
        [
            "https://example.com",
            "http://example.com/docs",
            "https://e.com/" + "a" * 286,
        ],
    )
    def test_full_clean_accepts_http_and_https_urls(
        self, user: User, make_item: MakeItem, url: str
    ) -> None:
        item = make_item(user, content_type=Item.ContentType.URL, content="")
        item.url = url  # set after saving: the database refuses over 2,048

        item.full_clean()

    @pytest.mark.parametrize(
        "url", ["ftp://example.com", "https://e.com/" + "a" * 2035]
    )
    def test_full_clean_rejects_other_schemes_and_urls_over_2048(
        self, user: User, make_item: MakeItem, url: str
    ) -> None:
        item = make_item(user, content_type=Item.ContentType.URL, content="")
        item.url = url  # set after saving: the database refuses over 2,048

        with pytest.raises(ValidationError) as error:
            item.full_clean()
        assert "url" in error.value.message_dict


def test_str_of_collections_items_and_links(
    user: User, make_item: MakeItem, make_collection: MakeCollection
) -> None:
    item = make_item(user, title="useAuth Hook")
    collection = make_collection(user, name="React Patterns")
    link = ItemCollection.objects.create(item=item, collection=collection)

    assert str(collection) == "React Patterns"
    assert str(item) == "useAuth Hook"
    assert str(link) == "useAuth Hook in React Patterns"
