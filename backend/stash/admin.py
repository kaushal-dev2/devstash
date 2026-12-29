from django.contrib import admin
from django.db import models
from django.db.models import QuerySet
from django.http import HttpRequest

from stash.models import Collection, Item, ItemCollection, ItemType, StoredFile, Tag

# The owner is picked by id with a search popup (raw_id_fields), so the pages
# never load every user into a dropdown.


@admin.register(ItemType)
class ItemTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "icon", "color", "is_system", "user")
    list_filter = ("is_system",)
    search_fields = ("name",)
    list_select_related = ("user",)
    raw_id_fields = ("user",)


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ("name", "user")
    search_fields = ("name", "user__email")
    list_select_related = ("user",)
    raw_id_fields = ("user",)


class CollectionLinksInline(admin.TabularInline):
    """On an item's page: the collections it is in."""

    model = ItemCollection
    fk_name = "item"
    extra = 0
    autocomplete_fields = ("collection",)
    readonly_fields = ("added_at",)
    verbose_name = "collection link"


class ItemLinksInline(admin.TabularInline):
    """On a collection's page: the items in it."""

    model = ItemCollection
    fk_name = "collection"
    extra = 0
    autocomplete_fields = ("item",)
    readonly_fields = ("added_at",)
    verbose_name = "item link"


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "is_favorite", "updated_at")
    list_filter = ("is_favorite",)
    search_fields = ("name", "user__email")
    list_select_related = ("user",)
    raw_id_fields = ("user",)
    readonly_fields = ("id", "created_at", "updated_at")
    inlines = (ItemLinksInline,)


@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "item_type",
        "user",
        "is_pinned",
        "is_favorite",
        "updated_at",
    )
    list_filter = ("item_type", "content_type", "is_pinned", "is_favorite")
    search_fields = ("title", "description")
    list_select_related = ("item_type", "user")
    raw_id_fields = ("user",)
    autocomplete_fields = ("tags",)
    readonly_fields = ("id", "created_at", "updated_at")
    inlines = (CollectionLinksInline,)
    # A link typed without a scheme gets https://, the Django 6.0 default.
    formfield_overrides = {models.URLField: {"assume_scheme": "https"}}

    def get_queryset(self, request: HttpRequest) -> QuerySet[Item]:
        # Expired uploads stay listed here until the purge deletes them.
        return Item.all_objects.select_related(*self.list_select_related)


@admin.register(StoredFile)
class StoredFileAdmin(admin.ModelAdmin):
    """Read-only, and never shows the bytes: uploads are users' private files."""

    list_display = ("item", "content_type", "size", "created_at")
    list_select_related = ("item",)
    fields = ("item", "content_type", "size", "created_at")
    readonly_fields = fields

    def get_queryset(self, request: HttpRequest) -> QuerySet[StoredFile]:
        return super().get_queryset(request).defer("data")

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(
        self, request: HttpRequest, obj: StoredFile | None = None
    ) -> bool:
        return False


@admin.register(ItemCollection)
class ItemCollectionAdmin(admin.ModelAdmin):
    list_display = ("item", "collection", "added_at")
    search_fields = ("item__title", "collection__name")
    list_select_related = ("item", "collection")
    autocomplete_fields = ("item", "collection")
