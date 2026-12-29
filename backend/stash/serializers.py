"""Serializers for the stash API. Output field names match `frontend/src/types/`."""

from uuid import UUID

from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.uploadedfile import UploadedFile
from rest_framework import serializers

from stash import services
from stash.models import Collection, Item, ItemType
from stash.uploads import TEXT_TYPES, clean_file_name, detect_type, is_image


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
            "file_name",
            "file_size",
            "expires_at",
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
    """The item list's query string: `?type=snippet` or `?collection=<id>`, exactly
    one of them. Needs `user` in context."""

    type = serializers.CharField(
        required=False, help_text="A type's name, e.g. snippet."
    )
    collection = serializers.UUIDField(required=False, help_text="A collection's id.")

    def validate_type(self, value: str) -> ItemType:
        item_type = (
            services.visible_item_types(self.context["user"]).filter(name=value).first()
        )
        if item_type is None:
            raise serializers.ValidationError("Unknown item type.")
        return item_type

    def validate_collection(self, value: UUID) -> Collection:
        collection = Collection.objects.filter(
            user=self.context["user"], pk=value
        ).first()
        if collection is None:
            raise serializers.ValidationError("Unknown collection.")
        return collection

    def validate(self, attrs: dict) -> dict:
        if ("type" in attrs) == ("collection" in attrs):
            raise serializers.ValidationError(
                "Give either a type or a collection, not both."
            )
        return attrs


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
MAX_COLLECTIONS_PER_ITEM = 50
MAX_TAG_LENGTH = 50  # Tag.name's max_length
# Files and images are created only by POST /api/uploads/.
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
    if type_name in UPLOAD_TYPES:
        values["content"] = ""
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

    collection_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        default=list,
        max_length=MAX_COLLECTIONS_PER_ITEM,
    )

    def validate_collection_ids(self, value: list[UUID]) -> list[Collection]:
        """Each id once, and every one the user's own collection."""
        ids = list(dict.fromkeys(value))
        collections = {
            c.pk: c
            for c in Collection.objects.filter(user=self.context["user"], pk__in=ids)
        }
        if len(collections) != len(ids):
            raise serializers.ValidationError("Choose only your own collections.")
        return [collections[pk] for pk in ids]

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
            raise serializers.ValidationError(
                "Files and images are uploaded with POST /api/uploads/."
            )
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
        for field in ("tags", "collection_ids"):
            if field in attrs:
                values[field] = attrs[field]
        return values


class CollectionTypeSerializer(ItemTypeSummarySerializer):
    """A type a collection holds, with how many of its items are that type."""

    count = serializers.IntegerField(read_only=True)


class CollectionSerializer(serializers.Serializer):
    """A collection card on `/collections`. TypeScript: `Collection`."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    description = serializers.CharField(read_only=True)
    is_favorite = serializers.BooleanField(read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    item_types = CollectionTypeSerializer(many=True, read_only=True)
    dominant_color = serializers.CharField(read_only=True, allow_null=True)
    updated_at = serializers.DateTimeField(read_only=True)


class CollectionDetailSerializer(CollectionSerializer):
    """One collection, as its page header shows it. TypeScript: `CollectionDetail`."""

    created_at = serializers.DateTimeField(read_only=True)


class CollectionWriteSerializer(serializers.Serializer):
    """A new collection, or changes to one (with `partial=True`).
    TypeScript: `CollectionInput`."""

    name = serializers.CharField(max_length=100)
    description = serializers.CharField(
        required=False, allow_blank=True, default="", max_length=500
    )


class CollectionOptionSerializer(serializers.Serializer):
    """A collection as the item form's picker lists it. TS: `CollectionOption`."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)


class FavoriteToggleSerializer(serializers.Serializer):
    """A toggle-favorite answer. TypeScript: `FavoriteToggle`."""

    is_favorite = serializers.BooleanField(read_only=True)


class PinToggleSerializer(serializers.Serializer):
    """A toggle-pin answer. TypeScript: `PinToggle`."""

    is_pinned = serializers.BooleanField(read_only=True)


class FavoriteItemSerializer(serializers.Serializer):
    """An item row on `/favorites`. TypeScript: `FavoriteItem`."""

    id = serializers.UUIDField(read_only=True)
    title = serializers.CharField(read_only=True)
    item_type = ItemTypeSummarySerializer(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)


class FavoriteCollectionSerializer(serializers.Serializer):
    """A collection row on `/favorites`. TypeScript: `FavoriteCollection`."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)


class FavoritesSerializer(serializers.Serializer):
    """`GET /api/favorites/`. TypeScript: `Favorites`."""

    items = FavoriteItemSerializer(many=True, read_only=True)
    collections = FavoriteCollectionSerializer(many=True, read_only=True)


class SearchQuerySerializer(serializers.Serializer):
    """The search query string: `?q=hook`, trimmed, 1–100 characters."""

    q = serializers.CharField(max_length=100, help_text="Text to look for.")


class SearchItemSerializer(serializers.Serializer):
    """An item result in the palette. TypeScript: `SearchItem`."""

    id = serializers.UUIDField(read_only=True)
    title = serializers.CharField(read_only=True)
    item_type = ItemTypeSummarySerializer(read_only=True)
    preview = serializers.SerializerMethodField()

    def get_preview(self, item: Item) -> str:
        return services.search_preview(item)


class SearchCollectionSerializer(serializers.Serializer):
    """A collection result in the palette. TypeScript: `SearchCollection`."""

    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
    item_count = serializers.IntegerField(read_only=True)


class SearchResultsSerializer(serializers.Serializer):
    """`GET /api/search/`. TypeScript: `SearchResults`."""

    items = SearchItemSerializer(many=True, read_only=True)
    collections = SearchCollectionSerializer(many=True, read_only=True)


IMAGE_ERROR = "This isn't a PNG, JPEG, GIF or WebP image."
FILE_ERROR = "Upload a PDF or a UTF-8 text file: " + ", ".join(TEXT_TYPES) + "."


class UploadSerializer(serializers.Serializer):
    """A file or image: `POST /api/uploads/`, multipart. TypeScript: `UploadInput`.

    The file is checked in order: not empty, size, then its real type (from its
    bytes, never from the browser) against the kind chosen in `type`."""

    type = serializers.ChoiceField(choices=sorted(UPLOAD_TYPES))
    file = serializers.FileField()
    title = serializers.CharField(
        max_length=200, required=False, allow_blank=True, default=""
    )
    description = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_file(self, value: UploadedFile) -> UploadedFile:
        if value.size > settings.UPLOAD_MAX_BYTES:
            limit = settings.UPLOAD_MAX_BYTES // (1024 * 1024)
            raise serializers.ValidationError(f"Files can be at most {limit} MB.")
        return value

    def validate(self, attrs: dict) -> dict:
        upload = attrs["file"]
        data = upload.read()
        name = clean_file_name(upload.name or "")
        content_type = detect_type(name, data)
        wants_image = attrs["type"] == "image"
        if content_type is None or is_image(content_type) != wants_image:
            raise serializers.ValidationError(
                {"file": [IMAGE_ERROR if wants_image else FILE_ERROR]}
            )
        return {
            "item_type": ItemType.objects.get(name=attrs["type"], user__isnull=True),
            # DRF has already trimmed the title.
            "title": attrs["title"] or name[:200],
            "description": attrs["description"],
            "file_name": name,
            "data": data,
            "content_type": content_type,
        }


class UploadResultSerializer(ItemDetailSerializer):
    """The new upload: the item plus the type detected from its bytes.
    Needs `file_content_type` in context. TypeScript: `UploadResult`."""

    file_content_type = serializers.SerializerMethodField()

    class Meta(ItemDetailSerializer.Meta):
        fields = [*ItemDetailSerializer.Meta.fields, "file_content_type"]

    def get_file_content_type(self, item: Item) -> str:
        return self.context["file_content_type"]
