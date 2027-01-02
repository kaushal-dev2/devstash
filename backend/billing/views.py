from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from billing import services
from billing.plans import get_plans
from billing.serializers import OrderSerializer, PlanSerializer
from billing.throttles import OrderRateThrottle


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


class OrderView(APIView):
    """Open an order for Pro. The body is ignored: the server sets the price."""

    throttle_classes = [OrderRateThrottle]

    @extend_schema(
        summary="Create an order for a year of Pro",
        request=None,
        responses={
            201: OrderSerializer,
            403: OpenApiResponse(
                description='Already Pro: `{"code": "already_pro", ...}`'
            ),
            429: OpenApiResponse(description="More than 10 orders in an hour"),
        },
    )
    def post(self, request: Request) -> Response:
        try:
            payment = services.create_order(request.user)
        except services.AlreadyPro:
            return Response(
                {"code": "already_pro", "detail": "You already have Pro."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(OrderSerializer(payment).data, status=status.HTTP_201_CREATED)
