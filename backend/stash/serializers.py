"""Serializers for the stash API. Output field names match `frontend/src/types/`."""

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from stash import services
from stash.models import Item, ItemType


class ItemTypeWithCountSerializer(serializers.ModelSerializer):
    """An item type with the user's item count. TypeScript: `ItemType`."""

    count = serializers.IntegerField(read_only=True)  # annotated by the query

    class Meta:
        model = ItemType
        fields = ["id", "name", "icon", "color", "is_system", "count"]


class SidebarCollectionSerializer(serializers.Serializer):
    """A collection as the sidebar lists it. TypeScript: `SidebarCollection`."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    is_favorite = serializers.BooleanField(read_only=True)
    dominant_color = serializers.CharField(read_only=True, allow_null=True)


class SidebarCollectionsSerializer(serializers.Serializer):
    """TypeScript: `SidebarCollections`."""

    favorites = SidebarCollectionSerializer(many=True, read_only=True)
    recents = SidebarCollectionSerializer(many=True, read_only=True)


class ItemTypeSummarySerializer(serializers.Serializer):
    """The part of a type that items and collections carry. TS: `ItemTypeSummary`."""

    name = serializers.CharField(read_only=True)
    icon = serializers.CharField(read_only=True)
    color = serializers.CharField(read_only=True)


class ItemSummarySerializer(serializers.ModelSerializer):
    """An item as lists show it. TypeScript: `ItemSummary`."""

    item_type = ItemTypeSummarySerializer(read_only=True)
    tags = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")

    class Meta:
        model = Item
        fields = [
            "id",
            "title",
            "description",
            "content",
            "url",
            "is_favorite",
            "is_pinned",
            "item_type",
            "tags",
            "updated_at",
        ]


class DashboardCollectionSerializer(SidebarCollectionSerializer):
    """A collection card on the dashboard. TypeScript: `DashboardCollection`."""

    description = serializers.CharField(read_only=True)
    item_types = ItemTypeSummarySerializer(many=True, read_only=True)


class DashboardStatsSerializer(serializers.Serializer):
    """TypeScript: `DashboardStats`."""

    total_items = serializers.IntegerField(read_only=True)
    total_collections = serializers.IntegerField(read_only=True)
    favorite_items = serializers.IntegerField(read_only=True)
    favorite_collections = serializers.IntegerField(read_only=True)


class DashboardSerializer(serializers.Serializer):
    """TypeScript: `Dashboard`."""

    stats = DashboardStatsSerializer(read_only=True)
    collections = DashboardCollectionSerializer(many=True, read_only=True)
    pinned_items = ItemSummarySerializer(many=True, read_only=True)
    recent_items = ItemSummarySerializer(many=True, read_only=True)


class ItemListQuerySerializer(serializers.Serializer):
    """The item list's query string: `?type=snippet`. Needs `user` in context."""

    type = serializers.CharField(help_text="A type's name, e.g. snippet.")

    def validate_type(self, value: str) -> ItemType:
        item_type = (
            services.visible_item_types(self.context["user"]).filter(name=value).first()
        )
        if item_type is None:
            raise serializers.ValidationError("Unknown item type.")
        return item_type


class ItemCollectionRefSerializer(serializers.Serializer):
    """A collection an item is in, as the drawer names it."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)


class ItemDetailSerializer(ItemSummarySerializer):
    """One item in full, as the drawer shows it. TypeScript: `ItemDetail`."""

    collections = ItemCollectionRefSerializer(many=True, read_only=True)

    class Meta(ItemSummarySerializer.Meta):
        fields = [
            *ItemSummarySerializer.Meta.fields,
            "content_type",
            "language",
            "collections",
            "created_at",
        ]


MAX_TAGS_PER_ITEM = 20
MAX_TAG_LENGTH = 50  # Tag.name's max_length
# Uploads arrive in step 30; until then these types can't be created.
UPLOAD_TYPES = frozenset({"file", "image"})
CODE_TYPES = frozenset({"snippet", "command"})


TEXT_FIELDS = ("title", "description", "content", "url", "language")


def apply_type_rules(type_name: str, values: dict) -> dict:
    """Keep only the fields the type uses, so a note never keeps a stray URL, and
    make a link's URL required and http(s). Create and update both use it."""
    values = dict(values)
    if type_name == "link":
        if not values["url"]:
            raise serializers.ValidationError({"url": ["Enter a URL."]})
        # The model's own validators: http or https only, a real address.
        for validator in Item._meta.get_field("url").validators:
            try:
                validator(values["url"])
            except DjangoValidationError as error:
                raise serializers.ValidationError({"url": error.messages}) from error
        values["content"] = ""
    else:
        values["url"] = ""
    if type_name not in CODE_TYPES:
        values["language"] = ""
    return values


class ItemFieldsSerializer(serializers.Serializer):
    """The fields create and update share, with their rules."""

    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default="")
    content = serializers.CharField(
        required=False, allow_blank=True, default="", trim_whitespace=False
    )
    url = serializers.CharField(
        required=False, allow_blank=True, default="", max_length=2048
    )
    language = serializers.CharField(
        required=False, allow_blank=True, default="", max_length=30
    )
    tags = serializers.ListField(
        # The length is checked in validate_tags: a child max_length would report
        # {"tags": {"0": [...]}}, which the browser's error parser doesn't read.
        child=serializers.CharField(allow_blank=True),
        required=False,
        default=list,
        max_length=MAX_TAGS_PER_ITEM,
    )

    def validate_tags(self, value: list[str]) -> list[str]:
        """Trimmed, lowercased, empty names dropped, each name once, in order."""
        names = [name.strip().lower() for name in value]
        if any(len(name) > MAX_TAG_LENGTH for name in names):
            raise serializers.ValidationError(
                f"Each tag can be at most {MAX_TAG_LENGTH} characters."
            )
        return list(dict.fromkeys(name for name in names if name))


class ItemWriteSerializer(ItemFieldsSerializer):
    """A new item: `POST /api/items/`. Needs `user` in context.
    TypeScript: `ItemCreateInput`."""

    type = serializers.CharField(help_text="A type's name, e.g. snippet.")

    def validate_type(self, value: str) -> ItemType:
        item_type = (
            services.visible_item_types(self.context["user"]).filter(name=value).first()
        )
        if item_type is None:
            raise serializers.ValidationError("Unknown item type.")
        if item_type.name in UPLOAD_TYPES:
            raise serializers.ValidationError("Files and images can't be added yet.")
        return item_type

    def validate(self, attrs: dict) -> dict:
        return apply_type_rules(attrs["type"].name, attrs)


class ItemUpdateSerializer(ItemFieldsSerializer):
    """Changes to an item: `PATCH /api/items/{id}/`, used with `partial=True` and
    the item as `instance`. The type can't change. TypeScript: `ItemUpdateInput`."""

    def validate(self, attrs: dict) -> dict:
        if "type" in self.initial_data:
            raise serializers.ValidationError(
                {"type": ["The type of an item can't be changed."]}
            )
        item: Item = self.instance
        # The rules apply to the item as it will be: saved values plus the changes.
        merged = {
            field: attrs.get(field, getattr(item, field)) for field in TEXT_FIELDS
        }
        values = apply_type_rules(item.item_type.name, merged)
        if "tags" in attrs:
            values["tags"] = attrs["tags"]
        return values
