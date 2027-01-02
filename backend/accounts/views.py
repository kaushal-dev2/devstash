"""The signed-in user's own account. Signing in and out is allauth's job."""

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import MeSerializer
from accounts.services import get_me


class MeView(APIView):
    """The signed-in user's plan and how much of it they use."""

    @extend_schema(
        summary="The signed-in user's plan and usage", responses=MeSerializer
    )
    def get(self, request: Request) -> Response:
        return Response(MeSerializer(get_me(request.user)).data)
