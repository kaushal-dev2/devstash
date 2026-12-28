# Adapted from DevStash by Brad Traversy, MIT License.
"""The demo content that `manage.py seed_demo` creates. Only that command reads it.

Types are given by system type name; the command looks them up.
"""

from typing import TypedDict


class DemoUser(TypedDict):
    email: str
    first_name: str
    last_name: str


class DemoCollection(TypedDict):
    name: str
    description: str
    default_type: str | None
    is_favorite: bool


# example.com is reserved for examples, so this is never a real address.
DEMO_USER: DemoUser = {
    "email": "demo@example.com",
    "first_name": "Demo",
    "last_name": "User",
}

DEMO_COLLECTIONS: list[DemoCollection] = [
    {
        "name": "React Patterns",
        "description": "Reusable React patterns and hooks",
        "default_type": "snippet",
        "is_favorite": True,
    },
    {
        "name": "AI Workflows",
        "description": "AI prompts and workflow automations",
        "default_type": "prompt",
        "is_favorite": True,
    },
    {
        "name": "DevOps",
        "description": "Infrastructure and deployment resources",
        "default_type": None,
        "is_favorite": False,
    },
    # DevStash's seed groups items under the next two names but never creates them.
    {
        "name": "Terminal Commands",
        "description": "Handy shell, git and npm commands",
        "default_type": "command",
        "is_favorite": False,
    },
    {
        "name": "Design Resources",
        "description": "UI libraries, docs and icons",
        "default_type": "link",
        "is_favorite": False,
    },
]
