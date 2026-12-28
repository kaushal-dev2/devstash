from django.conf import settings
from django.db import DatabaseError, connection
from django.http import HttpRequest, HttpResponse, HttpResponseNotFound
from django.utils.cache import patch_cache_control
from django.views import View
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

HealthSerializer = inline_serializer(
    name="Health",
    fields={
        "status": serializers.ChoiceField(choices=["ok", "error"]),
        "database": serializers.ChoiceField(choices=["ok", "unreachable"]),
    },
)


class HealthView(APIView):
    """Report whether the API is up and can reach the database."""

    # Public: uptime checks and deploy checks call this without signing in.
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        summary="Health check",
        responses={200: HealthSerializer, 503: HealthSerializer},
    )
    def get(self, request: Request) -> Response:
        try:
            connection.ensure_connection()
        except DatabaseError:
            return Response(
                {"status": "error", "database": "unreachable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({"status": "ok", "database": "ok"})


class FrontendView(View):
    """React's index.html for page routes, so React Router can take over.

    Read on each request: the file is small, and a new build shows up at once.
    """

    def get(self, request: HttpRequest) -> HttpResponse:
        index = settings.FRONTEND_BUILD_DIR / "index.html"
        if not index.exists():
            return HttpResponseNotFound(
                "The frontend isn't built. Run build_frontend.sh.",
                content_type="text/plain",
            )
        response = HttpResponse(index.read_text(encoding="utf-8"))
        # Always check for a new deploy; the hashed assets under /static/ can be
        # cached for long.
        patch_cache_control(response, no_cache=True)
        return response
