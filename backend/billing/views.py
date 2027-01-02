from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import MeSerializer
from accounts.services import get_me
from billing import services
from billing.plans import get_plans
from billing.providers.base import PaymentsUnavailable
from billing.providers.razorpay import InvalidWebhook
from billing.serializers import (
    MockPayResultSerializer,
    MockPaySerializer,
    OrderSerializer,
    PlanSerializer,
    VerifySerializer,
)
from billing.throttles import OrderRateThrottle

INVALID_PAYMENT_RESPONSE = OpenApiResponse(
    description="Field errors: a bad signature, or an order that is finished"
)
UNKNOWN_ORDER_RESPONSE = OpenApiResponse(description="Not one of the user's orders")
UNAVAILABLE_RESPONSE = OpenApiResponse(
    description='No answer from the provider: `{"code": "payments_unavailable", ...}`'
)


def order_closed() -> Response:
    return Response(
        {"order_id": ["This order is already finished. Start a new one."]},
        status=status.HTTP_400_BAD_REQUEST,
    )


def payments_unavailable() -> Response:
    return Response(
        {
            "code": "payments_unavailable",
            "detail": "Payments aren't available right now. Try again in a moment.",
        },
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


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
            503: UNAVAILABLE_RESPONSE,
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
        except PaymentsUnavailable:
            return payments_unavailable()
        return Response(OrderSerializer(payment).data, status=status.HTTP_201_CREATED)


class MockPayView(APIView):
    """Play the bank for the mock checkout. 404 with a real provider."""

    @extend_schema(
        summary="Simulate a payment (mock provider only)",
        request=MockPaySerializer,
        responses={
            200: MockPayResultSerializer,
            400: INVALID_PAYMENT_RESPONSE,
            404: UNKNOWN_ORDER_RESPONSE,
        },
    )
    def post(self, request: Request) -> Response:
        serializer = MockPaySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            paid = services.mock_pay(request.user, **serializer.validated_data)
        except services.OrderClosed:
            return order_closed()
        payment_id, signature = paid or (None, None)
        result = {"payment_id": payment_id, "signature": signature}
        return Response(MockPayResultSerializer(result).data)


class VerifyView(APIView):
    """Check a payment's signature and grant Pro. Safe to send twice."""

    @extend_schema(
        summary="Verify a payment and grant Pro; answers like /api/me/",
        request=VerifySerializer,
        responses={
            200: MeSerializer,
            400: INVALID_PAYMENT_RESPONSE,
            404: UNKNOWN_ORDER_RESPONSE,
            409: OpenApiResponse(
                description='Not captured yet: `{"code": "payment_pending", ...}`'
            ),
            503: UNAVAILABLE_RESPONSE,
        },
    )
    def post(self, request: Request) -> Response:
        serializer = VerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = services.verify_payment(request.user, **serializer.validated_data)
        except services.InvalidPayment:
            return Response(
                {"signature": ["This payment could not be verified."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except services.OrderClosed:
            return order_closed()
        except services.PaymentPending:
            return Response(
                {
                    "code": "payment_pending",
                    "detail": "Your payment is still being confirmed. "
                    "Check again in a moment.",
                },
                status=status.HTTP_409_CONFLICT,
            )
        except PaymentsUnavailable:
            return payments_unavailable()
        return Response(MeSerializer(get_me(user)).data)


class RazorpayWebhookView(APIView):
    """Razorpay calls this when an order is paid. Any 2xx stops it from resending."""

    # Public: Razorpay has no account here. Its signature proves who is calling, and
    # without session auth there is no CSRF check to fail.
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        summary="Razorpay's webhook (signature-checked; 404 with the mock)",
        request=OpenApiTypes.OBJECT,
        responses={
            200: OpenApiResponse(description="Received"),
            400: OpenApiResponse(description="Wrong signature or unreadable"),
            404: OpenApiResponse(description="Razorpay isn't the provider"),
            503: UNAVAILABLE_RESPONSE,
        },
    )
    def post(self, request: Request) -> Response:
        signature = request.headers.get("X-Razorpay-Signature", "")
        try:
            # The raw bytes, not request.data: the signature covers them exactly.
            services.handle_webhook(request.body, signature)
        except InvalidWebhook:
            return Response(
                {"detail": "Invalid webhook."}, status=status.HTTP_400_BAD_REQUEST
            )
        except PaymentsUnavailable:
            return payments_unavailable()
        return Response()
