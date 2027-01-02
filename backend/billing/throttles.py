from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework.request import Request
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from billing.models import Payment

WINDOW = timedelta(hours=1)


class OrderRateThrottle(BaseThrottle):
    """At most ORDERS_PER_HOUR orders per user in any hour. Counts payment rows,
    because DRF's cache is separate on each Vercel instance (as for uploads)."""

    def allow_request(self, request: Request, view: APIView) -> bool:
        recent = Payment.objects.filter(
            user=request.user, created_at__gte=timezone.now() - WINDOW
        ).order_by("created_at")
        times = list(
            recent.values_list("created_at", flat=True)[: settings.ORDERS_PER_HOUR]
        )
        self.oldest = times[0] if times else None
        return len(times) < settings.ORDERS_PER_HOUR

    def wait(self) -> float | None:
        """Seconds until the oldest order in the hour stops counting."""
        if self.oldest is None:
            return None
        return max((self.oldest + WINDOW - timezone.now()).total_seconds(), 0)
