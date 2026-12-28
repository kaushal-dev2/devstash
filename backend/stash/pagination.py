"""Page shapes for stash lists."""

from typing import Any

from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class ItemPagination(PageNumberPagination):
    """DRF's page numbers (PAGE_SIZE items a page), plus `total_pages`, so the
    browser never needs to know the page size to draw its page links."""

    def get_paginated_response(self, data: Any) -> Response:
        return Response(
            {
                "count": self.page.paginator.count,
                "total_pages": self.page.paginator.num_pages,
                "next": self.get_next_link(),
                "previous": self.get_previous_link(),
                "results": data,
            }
        )

    def get_paginated_response_schema(self, schema: dict[str, Any]) -> dict[str, Any]:
        response_schema = super().get_paginated_response_schema(schema)
        response_schema["properties"]["total_pages"] = {"type": "integer", "example": 2}
        response_schema.setdefault("required", []).append("total_pages")
        return response_schema
