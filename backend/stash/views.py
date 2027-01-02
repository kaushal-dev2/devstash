"""Stash endpoints. Signed-in users only (the default permission)."""

from django.core.exceptions import TooManyFilesSent
from django.db.models import QuerySet
from django.http import FileResponse, Http404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from stash import services
from stash.models import Collection, Item, StoredFile
from stash.pagination import ItemPagination
from stash.providers import get_file_storage
from stash.serializers import (
    CollectionDetailSerializer,
    CollectionOptionSerializer,
    CollectionSerializer,
    CollectionWriteSerializer,
    DashboardSerializer,
    FavoritesSerializer,
    FavoriteToggleSerializer,
    ItemDetailSerializer,
    ItemListQuerySerializer,
    ItemSummarySerializer,
    ItemTypeWithCountSerializer,
    ItemUpdateSerializer,
    ItemWriteSerializer,
    PinToggleSerializer,
    SearchQuerySerializer,
    SearchResultsSerializer,
    SidebarCollectionsSerializer,
    UploadResultSerializer,
    UploadSerializer,
)
from stash.throttles import UploadRateThrottle
from stash.uploads import file_response

LIMIT_REACHED_RESPONSE = OpenApiResponse(
    description='The Free plan is full: `{"code": "limit_reached", ...}`'
)


def limit_reached(error: services.LimitReached) -> Response:
    return Response(
        {"code": "limit_reached", "detail": str(error)},
        status=status.HTTP_403_FORBIDDEN,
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


class FavoritesView(APIView):
    """Every favorite item and collection of the signed-in user."""

    @extend_schema(
        summary="The user's favorite items and collections, newest first",
        responses=FavoritesSerializer,
    )
    def get(self, request: Request) -> Response:
        return Response(FavoritesSerializer(services.get_favorites(request.user)).data)


class SearchView(APIView):
    """Search the signed-in user's items and collections."""

    @extend_schema(
        summary="Items and collections containing the text, title matches first",
        parameters=[SearchQuerySerializer],
        responses=SearchResultsSerializer,
    )
    def get(self, request: Request) -> Response:
        query = SearchQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        results = services.search(request.user, query.validated_data["q"])
        return Response(SearchResultsSerializer(results).data)


class UploadView(APIView):
    """Upload a file or image as a new item that is deleted an hour later."""

    parser_classes = [MultiPartParser]
    throttle_classes = [UploadRateThrottle]

    @extend_schema(
        summary="Upload a file or image (experimental: deleted after an hour)",
        request={"multipart/form-data": UploadSerializer},
        responses={
            201: UploadResultSerializer,
            400: OpenApiResponse(description="Field errors, for example on `file`"),
            403: OpenApiResponse(description='`{"code": "storage_full", ...}`'),
            429: OpenApiResponse(description="More than 10 uploads in an hour"),
        },
    )
    def post(self, request: Request) -> Response:
        try:
            data = request.data
        except TooManyFilesSent:
            # DATA_UPLOAD_MAX_NUMBER_FILES = 1; Django's own answer is an HTML page.
            return Response(
                {"file": ["Send one file at a time."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        upload = UploadSerializer(data=data)
        upload.is_valid(raise_exception=True)
        try:
            item = services.upload_file(request.user, upload.validated_data)
        except services.StorageFull:
            return Response(
                {
                    "code": "storage_full",
                    "detail": "Uploads are paused: the shared storage is full. "
                    "Files are deleted after an hour, so try again later.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        context = {"file_content_type": upload.validated_data["content_type"]}
        return Response(
            UploadResultSerializer(item, context=context).data,
            status=status.HTTP_201_CREATED,
        )


class ItemViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """The signed-in user's items: list by type, detail, create, edit and delete.
    Another user's item is never in the queryset, so it gives 404."""

    pagination_class = ItemPagination
    # PATCH edits; there's no PUT, since the browser only sends what changed.
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_serializer_class(self) -> type[serializers.BaseSerializer]:
        if self.action == "retrieve":
            return ItemDetailSerializer
        if self.action == "create":
            return ItemWriteSerializer
        if self.action == "partial_update":
            return ItemUpdateSerializer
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
        if "collection" in query.validated_data:
            return services.items_in_collection(
                self.request.user, query.validated_data["collection"]
            )
        return services.items_of_type(self.request.user, query.validated_data["type"])

    @extend_schema(
        summary="The user's items of one type or one collection, pinned first",
        parameters=[
            OpenApiParameter(
                "type", str, description="A type's name: snippet, ... (or collection)"
            ),
            OpenApiParameter(
                "collection", str, description="A collection's id (or type)"
            ),
        ],
    )
    def list(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().list(request, *args, **kwargs)

    @extend_schema(summary="One of the user's items in full")
    def retrieve(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().retrieve(request, *args, **kwargs)

    @extend_schema(
        summary="Create an item with its tags",
        request=ItemWriteSerializer,
        responses={201: ItemDetailSerializer, 403: LIMIT_REACHED_RESPONSE},
    )
    def create(self, request: Request, *args: object, **kwargs: object) -> Response:
        serializer = ItemWriteSerializer(
            data=request.data, context={"user": request.user}
        )
        serializer.is_valid(raise_exception=True)
        try:
            item = services.create_item(request.user, serializer.validated_data)
        except services.LimitReached as error:
            return limit_reached(error)
        return Response(ItemDetailSerializer(item).data, status=status.HTTP_201_CREATED)

    @extend_schema(
        summary="Change an item's fields or tags (not its type)",
        request=ItemUpdateSerializer,
        responses=ItemDetailSerializer,
    )
    def partial_update(
        self, request: Request, *args: object, **kwargs: object
    ) -> Response:
        item = self.get_object()
        serializer = ItemUpdateSerializer(
            item, data=request.data, partial=True, context={"user": request.user}
        )
        serializer.is_valid(raise_exception=True)
        item = services.update_item(item, serializer.validated_data)
        return Response(ItemDetailSerializer(item).data)

    @extend_schema(summary="Delete an item for good (its tags are kept)")
    def destroy(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        summary="Favorite or unfavorite an item",
        request=None,
        responses=FavoriteToggleSerializer,
    )
    @action(detail=True, methods=["post"], url_path="toggle-favorite")
    def toggle_favorite(self, request: Request, pk: str) -> Response:
        value = services.toggle_item_flag(request.user, pk, "is_favorite")
        return Response({"is_favorite": value})

    @extend_schema(
        summary="Pin or unpin an item", request=None, responses=PinToggleSerializer
    )
    @action(detail=True, methods=["post"], url_path="toggle-pin")
    def toggle_pin(self, request: Request, pk: str) -> Response:
        value = services.toggle_item_flag(request.user, pk, "is_pinned")
        return Response({"is_pinned": value})

    @extend_schema(
        summary="Download an upload's file (images are shown inline)",
        responses={
            (200, "application/octet-stream"): OpenApiTypes.BINARY,
            404: OpenApiResponse(
                description="Not the user's, expired, or an item with no file"
            ),
        },
    )
    @action(detail=True, methods=["get"])
    def download(self, request: Request, pk: str) -> FileResponse:
        # get_object() uses the viewset's queryset: the user's live items only.
        item = self.get_object()
        try:
            stored = get_file_storage().open(item)
        except StoredFile.DoesNotExist as error:
            raise Http404 from error
        return file_response(bytes(stored.data), stored.content_type, item.file_name)


class CollectionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """The signed-in user's collections. Another user's collection is never in the
    queryset, so it gives 404. Deleting one keeps its items."""

    pagination_class = ItemPagination
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_serializer_class(self) -> type[serializers.BaseSerializer]:
        if self.action == "retrieve":
            return CollectionDetailSerializer
        if self.action in ("create", "partial_update"):
            return CollectionWriteSerializer
        if self.action == "picker_options":
            return CollectionOptionSerializer
        return CollectionSerializer

    def get_queryset(self) -> QuerySet[Collection]:
        if getattr(self, "swagger_fake_view", False):  # schema generation
            return Collection.objects.none()
        return services.collections_with_counts(self.request.user)

    @extend_schema(summary="The user's collections, newest first, 21 per page")
    def list(self, request: Request, *args: object, **kwargs: object) -> Response:
        page = self.paginate_queryset(self.get_queryset())
        # One grouped query for the whole page's type summaries.
        services.add_type_summaries(page)
        return self.get_paginated_response(CollectionSerializer(page, many=True).data)

    @extend_schema(summary="One of the user's collections")
    def retrieve(self, request: Request, *args: object, **kwargs: object) -> Response:
        collection = self.get_object()
        services.add_type_summaries([collection])
        return Response(CollectionDetailSerializer(collection).data)

    @extend_schema(
        summary="Create a collection",
        request=CollectionWriteSerializer,
        responses={201: CollectionDetailSerializer, 403: LIMIT_REACHED_RESPONSE},
    )
    def create(self, request: Request, *args: object, **kwargs: object) -> Response:
        serializer = CollectionWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            collection = services.create_collection(
                request.user, serializer.validated_data
            )
        except services.LimitReached as error:
            return limit_reached(error)
        return Response(
            CollectionDetailSerializer(collection).data,
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="Rename a collection or change its description",
        request=CollectionWriteSerializer,
        responses=CollectionDetailSerializer,
    )
    def partial_update(
        self, request: Request, *args: object, **kwargs: object
    ) -> Response:
        collection = self.get_object()
        serializer = CollectionWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        collection = services.update_collection(collection, serializer.validated_data)
        return Response(CollectionDetailSerializer(collection).data)

    @extend_schema(summary="Delete a collection (its items are kept)")
    def destroy(self, request: Request, *args: object, **kwargs: object) -> Response:
        return super().destroy(request, *args, **kwargs)

    @extend_schema(
        summary="Favorite or unfavorite a collection",
        request=None,
        responses=FavoriteToggleSerializer,
    )
    @action(detail=True, methods=["post"], url_path="toggle-favorite")
    def toggle_favorite(self, request: Request, pk: str) -> Response:
        value = services.toggle_collection_favorite(request.user, pk)
        return Response({"is_favorite": value})

    # Not named `options`: that's the view's handler for HTTP OPTIONS.
    @extend_schema(
        summary="Every collection's id and name, for the item form's picker",
        responses=CollectionOptionSerializer(many=True),
    )
    @action(detail=False, methods=["get"], url_path="options")
    def picker_options(self, request: Request) -> Response:
        collections = Collection.objects.filter(user=request.user).order_by("name")
        return Response(CollectionOptionSerializer(collections, many=True).data)
