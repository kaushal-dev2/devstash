from stash.models import Item, StoredFile


class PostgresFileStorage:
    """Keeps the bytes in the `StoredFile` row, deleted with its item (CASCADE)."""

    def save(self, item: Item, data: bytes, content_type: str) -> StoredFile:
        return StoredFile.objects.create(
            item=item, data=data, content_type=content_type, size=len(data)
        )

    def open(self, item: Item) -> StoredFile:
        return StoredFile.objects.get(item=item)

    def delete(self, item: Item) -> None:
        StoredFile.objects.filter(item=item).delete()
