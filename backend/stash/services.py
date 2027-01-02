"""Queries the stash API runs. Each function takes the user, so none can forget
to scope its rows to the signed-in user."""

from collections import defaultdict
from collections.abc import Iterable
from typing import Literal, TypedDict
from uuid import UUID

from django.conf import settings
from django.db import transaction
from django.db.models import (
    Case,
    Count,
    Exists,
    OuterRef,
    Q,
    QuerySet,
    Sum,
    Value,
    When,
)
from django.db.models.functions import Substr
from django.utils import timezone
from rest_framework.generics import get_object_or_404

from accounts.models import User
from billing.plans import plan_for
from stash.models import (
    Collection,
    Item,
    ItemCollection,
    ItemType,
    StoredFile,
    Tag,
    live_q,
)
from stash.providers import get_file_storage

SIDEBAR_FAVORITES_LIMIT = 5
SIDEBAR_RECENTS_LIMIT = 3
DASHBOARD_COLLECTIONS_LIMIT = 6
DASHBOARD_RECENT_ITEMS_LIMIT = 10


class TypeSummary(TypedDict):
    name: str
    icon: str
    color: str
    count: int


class UsageCount(TypedDict):
    used: int
    limit: int | None  # None: unlimited


class Usage(TypedDict):
    items: UsageCount
    collections: UsageCount


class SidebarCollections(TypedDict):
    favorites: list[Collection]
    recents: list[Collection]


class DashboardStats(TypedDict):
    total_items: int
    total_collections: int
    favorite_items: int
    favorite_collections: int


class SearchResults(TypedDict):
    items: list[Item]
    collections: list[Collection]


SEARCH_ITEMS_LIMIT = 10
SEARCH_COLLECTIONS_LIMIT = 5
SEARCH_PREVIEW_LENGTH = 80
# Enough of the content for a one-line preview, without loading it all.
SEARCH_CONTENT_HEAD = 200


class Favorites(TypedDict):
    items: list[Item]
    collections: list[Collection]


ItemFlag = Literal["is_favorite", "is_pinned"]


class Dashboard(TypedDict):
    stats: DashboardStats
    collections: list[Collection]
    pinned_items: list[Item]
    recent_items: list[Item]


def _live_item_count() -> Count:
    """A collection's items, leaving out expired uploads. Counts through the join
    don't go through Item's default manager, so they need the filter here."""
    return Count("item_links", filter=live_q("item_links__item__"))


def get_item_types_with_counts(user: User) -> QuerySet[ItemType]:
    """The system types in sidebar order, each with `count`: the user's items.

    Count's filter= (not .filter()) keeps the types the user has no items of.
    """
    return (
        ItemType.objects.filter(user__isnull=True)
        .annotate(count=Count("items", filter=Q(items__user=user) & live_q("items__")))
        .order_by("id")
    )


def get_sidebar_collections(user: User) -> SidebarCollections:
    """Newest favourite collections, and the newest of the rest, with counts."""
    collections = (
        Collection.objects.filter(user=user)
        .annotate(item_count=_live_item_count())
        .order_by("-updated_at", "-created_at")
    )
    favorites = list(collections.filter(is_favorite=True)[:SIDEBAR_FAVORITES_LIMIT])
    recents = list(collections.filter(is_favorite=False)[:SIDEBAR_RECENTS_LIMIT])
    add_type_summaries([*favorites, *recents])
    return {"favorites": favorites, "recents": recents}


def type_counts_by_collection(
    collection_ids: Iterable[UUID],
) -> dict[UUID, list[TypeSummary]]:
    """The types each collection holds, most-used first, in one grouped query.

    Ties go to the system type order (the type's id).
    """
    rows = (
        ItemCollection.objects.filter(collection_id__in=list(collection_ids))
        .filter(live_q("item__"))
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
                "count": row["uses"],
            }
        )
    return types


def add_type_summaries(collections: list[Collection]) -> None:
    """Set `item_types` (most-used first) and `dominant_color` on each collection.

    `dominant_color` is the most-used type's colour, or None when it's empty.
    """
    types = type_counts_by_collection(c.id for c in collections)
    for collection in collections:
        collection.item_types = types.get(collection.id, [])
        held = collection.item_types
        collection.dominant_color = held[0]["color"] if held else None


def get_dashboard(user: User) -> Dashboard:
    """Everything the dashboard shows, in a fixed number of queries."""
    return {
        "stats": get_dashboard_stats(user),
        "collections": get_recent_collections(user),
        "pinned_items": list(items_for_cards(user).filter(is_pinned=True)),
        # Pinned items are left out, so no item shows in both sections.
        "recent_items": list(
            items_for_cards(user).filter(is_pinned=False)[:DASHBOARD_RECENT_ITEMS_LIMIT]
        ),
    }


def get_dashboard_stats(user: User) -> DashboardStats:
    """Two separate counts: one query over both tables would multiply the joins."""
    items = Item.objects.filter(user=user).aggregate(
        total_items=Count("id"),
        favorite_items=Count("id", filter=Q(is_favorite=True)),
    )
    collections = Collection.objects.filter(user=user).aggregate(
        total_collections=Count("id"),
        favorite_collections=Count("id", filter=Q(is_favorite=True)),
    )
    return {
        "total_items": items["total_items"],
        "total_collections": collections["total_collections"],
        "favorite_items": items["favorite_items"],
        "favorite_collections": collections["favorite_collections"],
    }


def get_recent_collections(user: User) -> list[Collection]:
    """The most recently updated collections, with counts and type summaries."""
    collections = list(
        Collection.objects.filter(user=user)
        .annotate(item_count=_live_item_count())
        .order_by("-updated_at", "-created_at")[:DASHBOARD_COLLECTIONS_LIMIT]
    )
    add_type_summaries(collections)
    return collections


def collections_with_counts(user: User) -> QuerySet[Collection]:
    """The user's collections, newest first, each with `item_count`. `id` comes
    last so equal timestamps keep one order and pages never repeat one."""
    return (
        Collection.objects.filter(user=user)
        .annotate(item_count=_live_item_count())
        .order_by("-updated_at", "-created_at", "id")
    )


def collection_detail(user: User, pk: UUID) -> Collection:
    """One collection with its count and type summaries, as the page header shows."""
    collection = collections_with_counts(user).get(pk=pk)
    add_type_summaries([collection])
    return collection


class LimitReached(Exception):
    """The user already has as many items or collections as their plan allows."""

    def __init__(self, kind: Literal["items", "collections"], limit: int) -> None:
        super().__init__(
            f"You've reached the Free plan's limit of {limit} {kind}. "
            "Upgrade to Pro to add more."
        )


def get_usage(user: User) -> Usage:
    """What the user has against what their plan allows. Uploads don't count:
    they delete themselves after an hour."""
    plan = plan_for(user)
    items = Item.objects.filter(user=user).exclude(content_type=Item.ContentType.FILE)
    return {
        "items": {"used": items.count(), "limit": plan.item_limit},
        "collections": {
            "used": Collection.objects.filter(user=user).count(),
            "limit": plan.collection_limit,
        },
    }


def _check_limit(user: User, kind: Literal["items", "collections"]) -> None:
    """Raise `LimitReached` if the user can't create one more. Call it first in
    the transaction that creates the row: the lock on the user's row makes a
    second request wait, then count what the first one saved."""
    if user.is_pro:
        return
    # no_key: saving a row that points at the user (an upload, say) isn't blocked.
    locked = User.objects.select_for_update(no_key=True).get(pk=user.pk)
    usage = get_usage(locked)[kind]
    if usage["limit"] is not None and usage["used"] >= usage["limit"]:
        raise LimitReached(kind, usage["limit"])


def create_collection(user: User, data: dict) -> Collection:
    """Create a collection. Raises `LimitReached`."""
    with transaction.atomic():
        _check_limit(user, "collections")
        collection = Collection.objects.create(
            user=user, name=data["name"], description=data.get("description", "")
        )
    return collection_detail(user, collection.pk)


def update_collection(collection: Collection, data: dict) -> Collection:
    for field in ("name", "description"):
        if field in data:
            setattr(collection, field, data[field])
    collection.save()
    return collection_detail(collection.user, collection.pk)


def items_in_collection(user: User, collection: Collection) -> QuerySet[Item]:
    """A collection's items for its page, in the type list's order."""
    return (
        items_for_cards(user)
        .filter(collections=collection)
        .order_by("-is_pinned", "-updated_at", "-created_at", "id")
    )


def items_for_cards(user: User) -> QuerySet[Item]:
    """The user's items, newest first, with what an item card shows loaded."""
    return (
        Item.objects.filter(user=user)
        .select_related("item_type")
        .prefetch_related("tags")
        .order_by("-updated_at", "-created_at")
    )


def visible_item_types(user: User) -> QuerySet[ItemType]:
    """The system types plus the user's own (S5), never another user's."""
    return ItemType.objects.filter(Q(user__isnull=True) | Q(user=user))


def items_of_type(user: User, item_type: ItemType) -> QuerySet[Item]:
    """One type's items for the list page: pinned first, then newest. `id` comes
    last so equal timestamps keep one order and pages never repeat an item."""
    return (
        items_for_cards(user)
        .filter(item_type=item_type)
        .order_by("-is_pinned", "-updated_at", "-created_at", "id")
    )


def items_for_detail(user: User) -> QuerySet[Item]:
    """The user's items with everything the drawer shows loaded."""
    return (
        Item.objects.filter(user=user)
        .select_related("item_type")
        .prefetch_related("tags", "collections")
    )


def create_item(user: User, data: dict) -> Item:
    """Create an item and its tags in one transaction. `data` is a validated
    `ItemWriteSerializer`: `type` is an ItemType, `tags` are clean names. Tags are
    always looked up or made under `user`, so another user's tag can't be used.
    Raises `LimitReached`."""
    item_type: ItemType = data["type"]
    content_type = (
        Item.ContentType.URL if item_type.name == "link" else Item.ContentType.TEXT
    )
    with transaction.atomic():
        _check_limit(user, "items")
        item = Item.objects.create(
            user=user,
            item_type=item_type,
            content_type=content_type,
            title=data["title"],
            description=data["description"],
            content=data["content"],
            url=data["url"],
            language=data["language"],
        )
        item.tags.set(_user_tags(user, data["tags"]))
        if data.get("collection_ids"):
            _set_collections(item, data["collection_ids"])
    return items_for_detail(user).get(pk=item.pk)


def update_item(item: Item, data: dict) -> Item:
    """Save validated `ItemUpdateSerializer` changes in one transaction. `tags`,
    when present, replace the item's tags; the type never changes."""
    with transaction.atomic():
        for field in ("title", "description", "content", "url", "language"):
            setattr(item, field, data[field])
        item.save()
        if "tags" in data:
            item.tags.set(_user_tags(item.user, data["tags"]))
        if "collection_ids" in data:
            _set_collections(item, data["collection_ids"])
    return items_for_detail(item.user).get(pk=item.pk)


def _set_collections(item: Item, collections: list[Collection]) -> None:
    """Put the item in exactly these collections (already checked to be the
    user's). The collections it joins or leaves count as updated, so they rise in
    the sidebar and lists."""
    before = set(item.collections.values_list("id", flat=True))
    after = {collection.pk for collection in collections}
    item.collections.set(collections)
    changed = before ^ after
    if changed:
        Collection.objects.filter(pk__in=changed).update(updated_at=timezone.now())


def _user_tags(user: User, names: list[str]) -> list[Tag]:
    """The user's tags with these clean names, made when missing. Always under
    `user`, so another user's tag can't be attached."""
    return [Tag.objects.get_or_create(user=user, name=name)[0] for name in names]


def toggle_item_flag(user: User, pk: object, field: ItemFlag) -> bool:
    """Flip an item's favorite or pin flag and return the new value. 404 for
    another user's item or a bad id."""
    with transaction.atomic():
        # The row lock makes two quick clicks flip twice, not both read the old
        # value.
        item = get_object_or_404(
            Item.objects.select_for_update().filter(user=user), pk=pk
        )
        value = not getattr(item, field)
        setattr(item, field, value)
        # Only this field: `updated_at` (auto_now) is left alone, since starring
        # or pinning isn't an edit.
        item.save(update_fields=[field])
    return value


def toggle_collection_favorite(user: User, pk: object) -> bool:
    """Flip a collection's favorite flag and return the new value. 404 for
    another user's collection or a bad id."""
    with transaction.atomic():
        collection = get_object_or_404(
            Collection.objects.select_for_update().filter(user=user), pk=pk
        )
        collection.is_favorite = not collection.is_favorite
        collection.save(update_fields=["is_favorite"])
    return collection.is_favorite


def get_favorites(user: User) -> Favorites:
    """Every favorite item and collection, newest first, with what a row shows."""
    items = (
        Item.objects.filter(user=user, is_favorite=True)
        .select_related("item_type")
        .only(
            "id",
            "title",
            "updated_at",
            "item_type__name",
            "item_type__icon",
            "item_type__color",
        )
        .order_by("-updated_at", "id")
    )
    collections = (
        Collection.objects.filter(user=user, is_favorite=True)
        .annotate(item_count=_live_item_count())
        .order_by("-updated_at", "id")
    )
    return {"items": list(items), "collections": list(collections)}


def search(user: User, q: str) -> SearchResults:
    """The user's items and collections containing `q` (any case), title or name
    matches first, then newest. Django escapes `%` and `_` for `icontains`, so they
    match literally."""
    tag_match = Exists(Tag.objects.filter(items=OuterRef("pk"), name__icontains=q))
    items = (
        Item.objects.filter(user=user)
        .filter(
            Q(title__icontains=q)
            | Q(description__icontains=q)
            | Q(content__icontains=q)
            | Q(url__icontains=q)
            | Q(item_type__name__icontains=q)
            | tag_match
        )
        .select_related("item_type")
        .defer("content")
        .annotate(
            content_head=Substr("content", 1, SEARCH_CONTENT_HEAD),
            title_match=_first_if(Q(title__icontains=q)),
        )
        .order_by("title_match", "-updated_at", "id")[:SEARCH_ITEMS_LIMIT]
    )
    collections = (
        Collection.objects.filter(user=user)
        .filter(Q(name__icontains=q) | Q(description__icontains=q))
        .annotate(
            item_count=_live_item_count(), name_match=_first_if(Q(name__icontains=q))
        )
        .order_by("name_match", "-updated_at", "id")[:SEARCH_COLLECTIONS_LIMIT]
    )
    return {"items": list(items), "collections": list(collections)}


def _first_if(condition: Q) -> Case:
    """0 for rows matching `condition`, 1 for the rest, to sort them first."""
    return Case(When(condition, then=Value(0)), default=Value(1))


def search_preview(item: Item) -> str:
    """One short line under a result: the description, else the URL, else the
    content's first non-empty line, cut to 80 characters."""
    text = item.description or item.url
    if not text:
        head = getattr(item, "content_head", "")
        text = next((line.strip() for line in head.splitlines() if line.strip()), "")
    if len(text) > SEARCH_PREVIEW_LENGTH:
        return text[: SEARCH_PREVIEW_LENGTH - 1].rstrip() + "…"
    return text


def purge_expired_files() -> int:
    """Delete expired uploads and their files; return how many items went. Runs at
    the start of each upload and from `manage.py purge_expired_files`."""
    storage = get_file_storage()
    with transaction.atomic():
        expired = list(Item.all_objects.filter(expires_at__lte=timezone.now()))
        for item in expired:
            storage.delete(item)
        Item.all_objects.filter(pk__in=[item.pk for item in expired]).delete()
    return len(expired)


class StorageFull(Exception):
    """New uploads would take the shared store past UPLOAD_TOTAL_MAX_BYTES."""


def upload_file(user: User, data: dict) -> Item:
    """Store a validated `UploadSerializer` upload as a new item that expires in
    UPLOAD_LIFETIME. Expired uploads are purged first, so they don't count
    towards the total. Raises `StorageFull`."""
    purge_expired_files()
    with transaction.atomic():
        # Two uploads at the same moment can both pass this check; the small
        # overshoot is accepted (docs/file-storage-plan.md, question 5).
        stored = StoredFile.objects.aggregate(total=Sum("size"))["total"] or 0
        if stored + len(data["data"]) > settings.UPLOAD_TOTAL_MAX_BYTES:
            raise StorageFull
        item = Item.objects.create(
            user=user,
            item_type=data["item_type"],
            content_type=Item.ContentType.FILE,
            title=data["title"],
            description=data["description"],
            file_name=data["file_name"],
            file_size=len(data["data"]),
            expires_at=timezone.now() + settings.UPLOAD_LIFETIME,
        )
        get_file_storage().save(item, data["data"], data["content_type"])
    return items_for_detail(user).get(pk=item.pk)
