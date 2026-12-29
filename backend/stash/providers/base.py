from typing import Protocol

from stash.models import Item, StoredFile


class FileStorage(Protocol):
    """Where an upload's bytes live. Postgres now; object storage (S6) later."""

    def save(self, item: Item, data: bytes, content_type: str) -> StoredFile: ...

    def open(self, item: Item) -> StoredFile:
        """The item's file. Raises `StoredFile.DoesNotExist` if it has none."""
        ...

    def delete(self, item: Item) -> None:
        """Remove the item's file, if any. Deleting an item does this too."""
        ...
