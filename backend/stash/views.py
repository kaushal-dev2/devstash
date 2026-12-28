"""Stash endpoints. Signed-in users only (the default permission)."""

from django.db.models import QuerySet
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import mixins, serializers, viewsets
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from stash import services
from stash.models import Item
from stash.pagination import ItemPagination
from stash.serializers import (
    DashboardSerializer,
    ItemDetailSerializer,
    ItemListQuerySerializer,
    ItemSummarySerializer,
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


class ItemViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet
):
    """The signed-in user's items: list by type and detail. Steps 20–21 add the
    rest. Another user's item is never in the queryset, so it gives 404."""

    pagination_class = ItemPagination

    def get_serializer_class(self) -> type[serializers.BaseSerializer]:
        if self.action == "retrieve":
            return ItemDetailSerializer
        return ItemSummarySerializer

    def get_queryset(self) -> QuerySet[Item]:
        if getattr(self, "swagger_fake_view", False):  # schema generation
            return Item.objects.none()
        if self.action != "list":
            return services.items_for_detail(self.request.user)
        query = ItemListQuerySerializer(
            data=self.request.query_params, context={"user": self.request.user}
        )
        query.is_valid(raise_exception=True)
        return services.items_of_type(self.request.user, query.validated_data["type"])

    @extend_schema(
        summary="The user's items of one type, pinned first",
        parameters=[
            OpenApiParameter(
                "type", str, required=True, description="A type's name: snippet, ..."
            )
        ],
    )
    def list(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="One of the user's items in full")
    def retrieve(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().retrieve(request, *args, **kwargs)
