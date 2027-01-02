"""GET /api/billing/plans/: public, with the numbers from settings."""

from django.test import override_settings
from rest_framework.test import APIClient

URL = "/api/billing/plans/"


def test_lists_both_plans_to_a_signed_out_visitor(api_client: APIClient) -> None:
    response = api_client.get(URL)

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": "free",
            "name": "Free",
            "price_paise": 0,
            "currency": "INR",
            "duration_days": None,
            "item_limit": 50,
            "collection_limit": 3,
        },
        {
            "id": "pro",
            "name": "Pro",
            "price_paise": 100_000,
            "currency": "INR",
            "duration_days": 365,
            "item_limit": None,
            "collection_limit": None,
        },
    ]


@override_settings(FREE_ITEM_LIMIT=7, FREE_COLLECTION_LIMIT=2, PRO_PRICE_PAISE=49_900)
def test_the_numbers_come_from_settings(api_client: APIClient) -> None:
    free, pro = api_client.get(URL).json()

    assert (free["item_limit"], free["collection_limit"]) == (7, 2)
    assert pro["price_paise"] == 49_900


def test_is_read_only(api_client: APIClient) -> None:
    assert api_client.post(URL, {}, format="json").status_code == 405
