from datetime import datetime, timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework.request import Request
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from stash.models import Item

WINDOW = timedelta(hours=1)


class UploadRateThrottle(BaseThrottle):
    """At most UPLOADS_PER_HOUR uploads per user in any hour.

    Counts the user's upload rows instead of using DRF's cache-based throttles:
    the cache is separate on each Vercel instance, so those counts would not add
    up (docs/file-storage-plan.md, question 4). Deleted uploads stop counting.
    """

    def allow_request(self, request: Request, view: APIView) -> bool:
        since = timezone.now() - WINDOW
        recent = Item.all_objects.filter(
            user=request.user,
            content_type=Item.ContentType.FILE,
            created_at__gte=since,
        ).order_by("created_at")
        times: list[datetime] = list(
            recent.values_list("created_at", flat=True)[: settings.UPLOADS_PER_HOUR]
        )
        self.oldest = times[0] if times else None
        return len(times) < settings.UPLOADS_PER_HOUR

    def wait(self) -> float | None:
        """Seconds until the oldest upload in the hour stops counting."""
        if self.oldest is None:
            return None
        return max((self.oldest + WINDOW - timezone.now()).total_seconds(), 0)
