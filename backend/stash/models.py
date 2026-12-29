import uuid

from django.conf import settings
from django.core.validators import RegexValidator, URLValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone

hex_color_validator = RegexValidator(
    regex=r"^#[0-9a-fA-F]{6}$",
    message="Enter a colour as # and 6 hex digits, for example #3b82f6.",
)

# URLField's own validator also allows ftp and ftps; this one runs as well.
http_url_validator = URLValidator(
    schemes=["http", "https"], message="Enter an http or https URL."
)


class ItemType(models.Model):
    """A kind of item: the 7 system types, or a user's own type (stretch S5)."""

    name = models.CharField(max_length=50)
    icon = models.CharField(max_length=50, help_text="A lucide icon name, e.g. Code.")
    color = models.CharField(max_length=7, validators=[hex_color_validator])
    is_system = models.BooleanField(default=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="item_types",
        help_text="Empty for system types.",
    )

    class Meta:
        # By id keeps the system order: snippet, prompt, command, ... link.
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"], name="unique_item_type_name_per_user"
            ),
            # Postgres never treats two NULLs as equal, so the rule above
            # alone would allow two system types with the same name.
            models.UniqueConstraint(
                fields=["name"],
                condition=Q(user__isnull=True),
                name="unique_system_item_type_name",
                violation_error_message="A system type with this name already exists.",
            ),
        ]

    def __str__(self) -> str:
        return self.name


class Tag(models.Model):
    """A tag. Each user has their own tags; two users can both have "react"."""

    name = models.CharField(max_length=50)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tags"
    )

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"], name="unique_tag_name_per_user"
            ),
        ]

    def __str__(self) -> str:
        return self.name


class Collection(models.Model):
    """A user's named group of items. Deleting it keeps the items."""

    # UUIDs, so ids in URLs can't be guessed or counted.
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    is_favorite = models.BooleanField(default=False)
    default_type = models.ForeignKey(
        ItemType,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="default_for_collections",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="collections"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        indexes = [
            models.Index(
                fields=["user", "is_favorite"], name="stash_coll_user_fav_idx"
            ),
            models.Index(
                fields=["user", "-updated_at"], name="stash_coll_user_updated_idx"
            ),
        ]

    def __str__(self) -> str:
        return self.name


def live_q(prefix: str = "") -> Q:
    """Items that haven't expired: no expiry, or one still ahead. `prefix` reaches
    items through a join: `live_q("item_links__item__")` inside a `Count` filter."""
    return Q(**{f"{prefix}expires_at__isnull": True}) | Q(
        **{f"{prefix}expires_at__gt": timezone.now()}
    )


class ItemQuerySet(models.QuerySet):
    def live(self) -> "ItemQuerySet":
        return self.filter(live_q())


class LiveItemManager(models.Manager.from_queryset(ItemQuerySet)):
    """The default manager: hides expired uploads, so no query can forget to.
    Reverse relations (`user.items`, `collection.items`) use it too."""

    def get_queryset(self) -> ItemQuerySet:
        return super().get_queryset().live()


class Item(models.Model):
    """One stashed thing: text (snippet, prompt, ...), a file or a URL."""

    class ContentType(models.TextChoices):
        TEXT = "TEXT", "Text"
        FILE = "FILE", "File"
        URL = "URL", "URL"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    content_type = models.CharField(max_length=4, choices=ContentType.choices)
    content = models.TextField(blank=True, help_text="For text types.")
    # File fields: used from step 30. Uploaded files expire an hour after upload.
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)
    file_name = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(
        null=True, blank=True, help_text="In bytes."
    )
    # 2,048, not Django's default 200, which is too short for many real links.
    url = models.URLField(max_length=2048, blank=True, validators=[http_url_validator])
    description = models.TextField(blank=True)
    language = models.CharField(
        max_length=30, blank=True, help_text="For syntax highlighting."
    )
    is_favorite = models.BooleanField(default=False)
    is_pinned = models.BooleanField(default=False)
    # PROTECT: a type that items use can't be deleted.
    item_type = models.ForeignKey(
        ItemType, on_delete=models.PROTECT, related_name="items"
    )
    tags = models.ManyToManyField(Tag, blank=True, related_name="items")
    collections = models.ManyToManyField(
        Collection, through="ItemCollection", blank=True, related_name="items"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="items"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # First is the default. Django's base manager (used to follow a link to one
    # item) stays unfiltered. The purge and admin need expired rows: all_objects.
    objects = LiveItemManager()
    all_objects = ItemQuerySet.as_manager()

    class Meta:
        # Pinned-first sorting belongs to the item list (step 18).
        ordering = ["-updated_at"]
        # item_type and user need no index of their own: Django indexes every
        # foreign key.
        indexes = [
            models.Index(
                fields=["user", "is_pinned"], name="stash_item_user_pinned_idx"
            ),
            models.Index(
                fields=["user", "is_favorite"], name="stash_item_user_fav_idx"
            ),
            models.Index(
                fields=["user", "-updated_at"], name="stash_item_user_updated_idx"
            ),
        ]

    def __str__(self) -> str:
        return self.title


class ItemCollection(models.Model):
    """Puts an item in a collection, once. Deleting either side removes the link."""

    item = models.ForeignKey(
        Item, on_delete=models.CASCADE, related_name="collection_links"
    )
    collection = models.ForeignKey(
        Collection, on_delete=models.CASCADE, related_name="item_links"
    )
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["item", "collection"], name="unique_item_per_collection"
            ),
        ]

    def __str__(self) -> str:
        return f"{self.item} in {self.collection}"


class StoredFile(models.Model):
    """An upload's bytes (experimental: Postgres, deleted with the item an hour
    after upload). Its own table, so item queries never load the bytes."""

    item = models.OneToOneField(
        Item, on_delete=models.CASCADE, related_name="stored_file", primary_key=True
    )
    data = models.BinaryField()
    # Detected from the bytes on upload, never taken from the browser.
    content_type = models.CharField(max_length=100)
    size = models.PositiveIntegerField(help_text="In bytes.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.content_type}, {self.size} bytes"
