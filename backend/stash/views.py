"""Read-only stash endpoints. Signed-in users only (the default permission)."""

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from stash import services
from stash.serializers import (
    DashboardSerializer,
    ItemTypeWithCountSerializer,
    SidebarCollectionsSerializer,
)


class ItemTypeListView(APIView):
    """The system item types with the signed-in user's item counts."""

    @extend_schema(
        summary="Item types with the user's item counts",
        responses=ItemTypeWithCountSerializer(many=True),
    )
    def get(self, request: Request) -> Response:
        item_types = services.get_item_types_with_counts(request.user)
        return Response(ItemTypeWithCountSerializer(item_types, many=True).data)


class SidebarCollectionsView(APIView):
    """The sidebar's favourite and recent collections."""

    @extend_schema(
        summary="Favourite and recent collections for the sidebar",
        responses=SidebarCollectionsSerializer,
    )
    def get(self, request: Request) -> Response:
        collections = services.get_sidebar_collections(request.user)
        return Response(SidebarCollectionsSerializer(collections).data)


class DashboardView(APIView):
    """Stats, recent collections, pinned and recent items, in one call."""

    @extend_schema(
        summary="Everything the dashboard shows",
        responses=DashboardSerializer,
    )
    def get(self, request: Request) -> Response:
        dashboard = services.get_dashboard(request.user)
        return Response(DashboardSerializer(dashboard).data)
