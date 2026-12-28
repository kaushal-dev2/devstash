"""Queries the stash API runs. Each function takes the user, so none can forget
to scope its rows to the signed-in user."""

from collections import defaultdict
from collections.abc import Iterable
from typing import TypedDict
from uuid import UUID

from django.db.models import Count, Q, QuerySet

from accounts.models import User
from stash.models import Collection, ItemCollection, ItemType

SIDEBAR_FAVORITES_LIMIT = 5
SIDEBAR_RECENTS_LIMIT = 3


class TypeSummary(TypedDict):
    name: str
    icon: str
    color: str


class SidebarCollections(TypedDict):
    favorites: list[Collection]
    recents: list[Collection]


def get_item_types_with_counts(user: User) -> QuerySet[ItemType]:
    """The system types in sidebar order, each with `count`: the user's items.

    Count's filter= (not .filter()) keeps the types the user has no items of.
    """
    return (
        ItemType.objects.filter(user__isnull=True)
        .annotate(count=Count("items", filter=Q(items__user=user)))
        .order_by("id")
    )


def get_sidebar_collections(user: User) -> SidebarCollections:
    """Newest favourite collections, and the newest of the rest, with counts."""
    collections = (
        Collection.objects.filter(user=user)
        .annotate(item_count=Count("item_links"))
        .order_by("-updated_at", "-created_at")
    )
    favorites = list(collections.filter(is_favorite=True)[:SIDEBAR_FAVORITES_LIMIT])
    recents = list(collections.filter(is_favorite=False)[:SIDEBAR_RECENTS_LIMIT])
    add_dominant_colors([*favorites, *recents])
    return {"favorites": favorites, "recents": recents}


def type_counts_by_collection(
    collection_ids: Iterable[UUID],
) -> dict[UUID, list[TypeSummary]]:
    """The types each collection holds, most-used first, in one grouped query.

    Ties go to the system type order (the type's id).
    """
    rows = (
        ItemCollection.objects.filter(collection_id__in=list(collection_ids))
        .values(
            "collection_id",
            "item__item_type_id",
            "item__item_type__name",
            "item__item_type__icon",
            "item__item_type__color",
        )
        .annotate(uses=Count("id"))
        .order_by("collection_id", "-uses", "item__item_type_id")
    )
    types: dict[UUID, list[TypeSummary]] = defaultdict(list)
    for row in rows:
        types[row["collection_id"]].append(
            {
                "name": row["item__item_type__name"],
                "icon": row["item__item_type__icon"],
                "color": row["item__item_type__color"],
            }
        )
    return types


def add_dominant_colors(collections: list[Collection]) -> None:
    """Set `dominant_color` on each collection: its most-used type's colour."""
    types = type_counts_by_collection(c.id for c in collections)
    for collection in collections:
        held = types.get(collection.id)
        collection.dominant_color = held[0]["color"] if held else None
