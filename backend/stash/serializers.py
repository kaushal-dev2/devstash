"""Output serializers for the stash API. Field names match `frontend/src/types/`."""

from rest_framework import serializers

from stash.models import ItemType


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
