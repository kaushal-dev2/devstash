from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

from stash.providers.base import FileStorage
from stash.providers.postgres import PostgresFileStorage


def get_file_storage() -> FileStorage:
    """The storage `FILE_STORAGE` names. Views and services call only this."""
    if settings.FILE_STORAGE == "postgres":
        return PostgresFileStorage()
    raise ImproperlyConfigured(f"Unknown FILE_STORAGE: {settings.FILE_STORAGE!r}")
