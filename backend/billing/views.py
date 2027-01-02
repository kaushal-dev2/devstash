from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from billing.plans import get_plans
from billing.serializers import PlanSerializer


class PlanListView(APIView):
    """The plans with their prices (in paise) and limits."""

    # Public: the homepage shows the prices to visitors who aren't signed in.
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        summary="The Free and Pro plans, with prices in paise",
        responses=PlanSerializer(many=True),
    )
    def get(self, request: Request) -> Response:
        return Response(PlanSerializer(get_plans(), many=True).data)
