# Created empty by Django 5.2.20 on 2026-12-28 12:12; the operations are hand-written.
# Creates the 7 system item types. The data is written here, not imported from
# app code, so later changes to the app can't change what this migration does.

from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor

SYSTEM_ITEM_TYPES = [
    # (name, lucide icon, colour), in the order the sidebar shows them.
    ("snippet", "Code", "#3b82f6"),
    ("prompt", "Sparkles", "#8b5cf6"),
    ("command", "Terminal", "#f97316"),
    ("note", "StickyNote", "#fde047"),
    ("file", "File", "#6b7280"),
    ("image", "Image", "#ec4899"),
    ("link", "Link", "#10b981"),
]


def create_system_item_types(
    apps: Apps, schema_editor: BaseDatabaseSchemaEditor
) -> None:
    # The historical model: a direct import could be a newer version than this
    # migration expects.
    ItemType = apps.get_model("stash", "ItemType")
    db_alias = schema_editor.connection.alias
    ItemType.objects.using(db_alias).bulk_create(
        ItemType(name=name, icon=icon, color=color, is_system=True)
        for name, icon, color in SYSTEM_ITEM_TYPES
    )


def delete_system_item_types(
    apps: Apps, schema_editor: BaseDatabaseSchemaEditor
) -> None:
    # If items use these types, PROTECT stops the delete, which is the safe outcome.
    ItemType = apps.get_model("stash", "ItemType")
    db_alias = schema_editor.connection.alias
    ItemType.objects.using(db_alias).filter(
        user__isnull=True, name__in=[name for name, _, _ in SYSTEM_ITEM_TYPES]
    ).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("stash", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(create_system_item_types, delete_system_item_types),
    ]
