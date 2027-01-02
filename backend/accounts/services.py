from datetime import datetime
from typing import TypedDict

from accounts.models import User
from billing.plans import plan_for
from stash.services import Usage, get_usage


class Me(TypedDict):
    email: str
    plan: str
    pro_until: datetime | None
    usage: Usage


def get_me(user: User) -> Me:
    """What `MeSerializer` shows: the user's plan and how much of it they use."""
    return {
        "email": user.email,
        "plan": plan_for(user).id,
        "pro_until": user.pro_until,
        "usage": get_usage(user),
    }
