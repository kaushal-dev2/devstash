"""The signed-in user's own account. Signing in and out is allauth's job."""

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import MeSerializer
from billing.plans import plan_for
from stash.services import get_usage


class MeView(APIView):
    """The signed-in user's plan and how much of it they use."""

    @extend_schema(
        summary="The signed-in user's plan and usage", responses=MeSerializer
    )
    def get(self, request: Request) -> Response:
        user = request.user
        me = {
            "email": user.email,
            "plan": plan_for(user).id,
            "pro_until": user.pro_until,
            "usage": get_usage(user),
        }
        return Response(MeSerializer(me).data)
