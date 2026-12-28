"""Serializers for the stash API. Output field names match `frontend/src/types/`."""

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
