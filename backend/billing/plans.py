"""The Free and Pro plans. Everything that asks "what may this user do?" asks
here; the numbers themselves live in settings.py."""

from dataclasses import dataclass
from typing import Literal

from django.conf import settings

from accounts.models import User

PLAN_IDS = ["free", "pro"]  # the serializers' choices


@dataclass(frozen=True)
class Plan:
    id: Literal["free", "pro"]
    name: str
    price_paise: int
    currency: str
    duration_days: int | None  # None: it never ends
    item_limit: int | None  # None: unlimited
    collection_limit: int | None


def free_plan() -> Plan:
    return Plan(
        id="free",
        name="Free",
        price_paise=0,
        currency="INR",
        duration_days=None,
        item_limit=settings.FREE_ITEM_LIMIT,
        collection_limit=settings.FREE_COLLECTION_LIMIT,
    )


def pro_plan() -> Plan:
    return Plan(
        id="pro",
        name="Pro",
        price_paise=settings.PRO_PRICE_PAISE,
        currency="INR",
        duration_days=settings.PRO_DURATION_DAYS,
        item_limit=None,
        collection_limit=None,
    )


def get_plans() -> list[Plan]:
    """Every plan, in the order the upgrade page shows them."""
    return [free_plan(), pro_plan()]


def plan_for(user: User) -> Plan:
    """The plan the user has right now."""
    return pro_plan() if user.is_pro else free_plan()
