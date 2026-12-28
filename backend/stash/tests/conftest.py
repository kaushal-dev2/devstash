"""Fixtures for the stash tests. Later steps (seed data, APIs) can reuse them."""

from collections.abc import Callable
from typing import Any

import pytest

from accounts.models import User
from stash.models import Collection, Item, ItemType


@pytest.fixture
def snippet_type(db: None) -> ItemType:
    """The system "snippet" type, which the data migration creates."""
    return ItemType.objects.get(name="snippet", user__isnull=True)


@pytest.fixture
def make_item(snippet_type: ItemType) -> Callable[..., Item]:
    """Create a text item for a user: `make_item(user, title="...")`."""

    def make(owner: User, **fields: Any) -> Item:
        defaults: dict[str, Any] = {
            "title": "useAuth Hook",
            "content_type": Item.ContentType.TEXT,
            "content": "const useAuth = () => {}",
            "item_type": snippet_type,
        }
        return Item.objects.create(user=owner, **(defaults | fields))

    return make


@pytest.fixture
def make_collection(db: None) -> Callable[..., Collection]:
    """Create a collection for a user: `make_collection(user, name="...")`."""

    def make(owner: User, **fields: Any) -> Collection:
        defaults: dict[str, Any] = {"name": "React Patterns"}
        return Collection.objects.create(user=owner, **(defaults | fields))

    return make
