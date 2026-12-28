# Core models

Roadmap step 7.

## Why

Everything DevStash stores (items, their types, tags and collections) needs tables before any API can read or write it. This step adds the `stash` app with those models, the 7 system item types, indexes for the queries later steps run, and admin pages to inspect the data. It's the first backend step since step 2 and starts phase 3.

## Spec sections to read

- `project-overview.md`: Data Model (Entity relationships, the `stash/models.py` sketch, Changes from the original DevStash schema, Seed data). Skip `accounts` (done in step 2) and `billing` (step 35).

## Requirements

- **New app `stash`**, created with `uv run python manage.py startapp stash` and added to `INSTALLED_APPS` after `accounts`. Not named `collections`, which would shadow Python's standard library.
- **Models** in `stash/models.py`, following the overview's sketch:

  | Model | Primary key | Key fields and rules |
  | --- | --- | --- |
  | `ItemType` | integer | `name`, `icon` (a lucide icon name), `color`, `is_system`, `user` (null for system types) |
  | `Tag` | integer | `name`, `user` |
  | `Collection` | UUID | `name`, `description`, `is_favorite`, `default_type` (optional), `user`, `created_at`, `updated_at` |
  | `Item` | UUID | `title`, `content_type` (`TEXT`, `FILE` or `URL`), `content`, `expires_at`, `file_name`, `file_size`, `url`, `description`, `language`, `is_favorite`, `is_pinned`, `item_type`, `tags`, `collections` (through `ItemCollection`), `user`, `created_at`, `updated_at` |
  | `ItemCollection` | integer | `item`, `collection`, `added_at` |

- **Validation on the model**, so the admin and later serializers share it:
  - `ItemType.color` must be a 6-digit hex colour such as `#3b82f6`.
  - `Item.url` accepts only `http` and `https`, up to 2,048 characters. Django's default `URLField` also allows `ftp` and stops at 200 characters, too short for many real links.
- **Uniqueness**, with `UniqueConstraint` and readable names:
  - `ItemType`: unique `(user, name)`, plus unique `name` where `user` is null. Postgres never treats two NULLs as equal, so the first rule alone would allow two system "snippet" types.
  - `Tag`: unique `(user, name)`. Two users can both have a "react" tag. DevStash's tags were global.
  - `ItemCollection`: unique `(item, collection)`.
- **What happens on delete:**
  - deleting a user deletes their items, collections, tags and custom types (`CASCADE`)
  - an item type that items use can't be deleted (`PROTECT`)
  - deleting a collection keeps its items; only the links go (`CASCADE` on `ItemCollection`)
  - deleting a collection's default type clears `default_type` (`SET_NULL`)
- **`related_name` on every relation used in reverse:**
  - `user.items`, `user.collections`, `user.tags` and `user.item_types`
  - `item_type.items`
  - `tag.items`
  - `collection.items`, through `ItemCollection`
  - `item.collection_links` and `collection.item_links` for the `ItemCollection` rows
  - `item_type.default_for_collections`
- **Indexes** for the queries steps 9, 18, 23 and 30 run:
  - `Item`: `(user, is_pinned)`, `(user, is_favorite)`, `(user, -updated_at)`, `(item_type)`, and `expires_at`
  - `Collection`: `(user, is_favorite)`, `(user, -updated_at)`
- **`__str__` and `Meta.ordering`** on every model:
  - `ItemType` by `id`, which keeps the system order: snippet, prompt, command, note, file, image, link
  - `Tag` by `name`
  - `Collection` and `Item` newest first (`-updated_at`). Pinned-first sorting is the item list's job (step 18).
  - `ItemCollection` newest first (`-added_at`)
- **System item types** come from a data migration (`RunPython`), so every database gets them on `migrate`. These are the 7 types from DevStash's seed, with the icons and colours the frontend already uses:

  | Name | Icon | Colour |
  | --- | --- | --- |
  | snippet | Code | `#3b82f6` |
  | prompt | Sparkles | `#8b5cf6` |
  | command | Terminal | `#f97316` |
  | note | StickyNote | `#fde047` |
  | file | File | `#6b7280` |
  | image | Image | `#ec4899` |
  | link | Link | `#10b981` |

  The data lives inside the migration file itself, not imported from app code, so later code changes can't alter what an old migration does. The reverse function deletes the 7 types (see Open questions).
- **Migrations:** `makemigrations stash --name initial`, then an empty migration `--name system_item_types` for the data. Both are committed with the models.
- **Admin** (`stash/admin.py`): every model registered, with:
  - `list_display`, `list_filter` and `search_fields` that fit each model
  - the owner picked with `raw_id_fields`, so the page doesn't load every user into a dropdown
  - an `ItemCollection` inline on both `Item` and `Collection`
  - the list pages loading related rows in one query (`list_select_related`)
- **Tests** in `stash/tests/test_models.py`, using the existing `user` and `other_user` fixtures.
- Local work and migrations run on the Neon `development` branch only.

## Out of scope

- `StoredFile` and file uploads (step 30). `expires_at`, `file_name` and `file_size` are added now, so files need no change to `Item` later.
- The expired-items queryset method (step 30, when file items exist).
- Checking that an item's fields match its type, for example that a link has a URL (serializers, step 20).
- Any API endpoint (step 9 onwards), and demo data (`seed_demo`, step 8).
- Custom item types in the UI (stretch S5). The `user` field on `ItemType` exists now, but nothing creates custom types yet.
- `billing.Payment` (step 35).

## Acceptance criteria

- [ ] `uv run python manage.py migrate` applies the `stash` migrations on the Neon `development` branch.
- [ ] After migrating, the database holds exactly the 7 system item types, with the names, icons and colours in the table above.
- [ ] `uv run python manage.py migrate stash zero` reverses cleanly while the tables are empty, and migrating again restores the 7 types.
- [ ] At http://127.0.0.1:8000/admin/, signed in as the superuser, the 5 models are listed under "Stash". Items and collections can be created and edited, with collection links in an inline.
- [ ] `uv run pytest` passes, with tests for:
  - the 7 system types from the data migration
  - unique system type names, and unique custom type names per user
  - unique tags per user, with the same tag name allowed for two users
  - an item added to the same collection only once
  - the item type that items use can't be deleted
  - deleting a collection keeps its items, and deleting a default type clears `default_type`
  - deleting a user deletes their items, collections and tags
  - `full_clean()` rejecting a non-hex colour and an `ftp://` URL
  - UUID primary keys on items and collections, and every model's `__str__`
- [ ] `ruff check`, `ruff format --check` and `makemigrations --check --dry-run` pass.

## Slices

1. **App, types and tags:**
   - create the `stash` app
   - `ItemType` and `Tag` with their constraints and validation
   - the initial migration, and the system types data migration
   - tests for both models and the data migration
2. **Collections and items:**
   - `Collection`, `Item` and `ItemCollection`, with indexes, delete rules and URL validation
   - a new migration for them
   - tests for the constraints, delete rules and validation
3. **Admin and migration checks:**
   - `stash/admin.py` for all 5 models
   - a browser check of the admin
   - the reverse-and-reapply check of the migrations on the development branch
   - review the SQL with `sqlmigrate`, to confirm the indexes and constraints

## Depends on

- 2 (done).
- Phase gate: phase 2 ("layout matches screenshots") passed with step 6.

## References

- `project-overview.md`: Data Model
- DevStash: `prisma/schema.prisma` (`ItemType`, `Item`, `Tag`, `Collection`, `ItemCollection`), `prisma/seed.ts` (system types)
- `frontend/src/lib/mockData.ts`: the same 7 types, icons and colours

## Decisions (approved 2026-12-28)

1. **Three migration files, one per slice**, as Django generates them: `0001_initial` (types and tags), `0002_system_item_types` (data), then the collections and items migration. No squashing.
2. **`ItemType.user` is added now**, for custom types later (stretch S5). The system-type constraint needs it.
3. **Reversing the system types migration deletes the 7 types.** If items already use them, `PROTECT` stops the reverse, which is the safe outcome.
4. **URL rules on the model:** only `http` and `https`, up to 2,048 characters, as well as in the serializer later.
