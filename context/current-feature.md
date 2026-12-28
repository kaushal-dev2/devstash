# Current Feature: Core models

## Status

In Review

## Spec

`context/features/core-models-spec.md`

## Goals

- New `stash` app with `ItemType`, `Tag`, `Collection`, `Item` and `ItemCollection`, following the overview's data model
- Unique system type names, unique custom type names and tags per user, each item in a collection once
- Delete rules: user deletes cascade, used types are protected, collections keep their items, default types clear
- Model validation: hex colours, `http`/`https` URLs up to 2,048 characters
- `related_name`, `__str__`, ordering and indexes on every model, as the spec lists
- The 7 system types from a reversible data migration, data kept inside the migration
- Admin pages for all 5 models, with `ItemCollection` inlines
- pytest tests for the data migration, constraints, delete rules and validation; ruff and `makemigrations --check` pass

## Slices

- [x] 1. App, types and tags
- [x] 2. Collections and items
- [x] 3. Admin and migration checks

## Notes

- Depends on step 2 (done). Phase 2 gate passed with step 6.
- Decisions (approved 2026-12-28): three migration files, one per slice; `ItemType.user` added now; reversing the data migration deletes the 7 types; URL rules on the model.
- Migrations run on the Neon `development` branch only. Run `uv run pytest --create-db` after each new migration.
- `StoredFile` and the expired-items queryset wait for step 30.
- Kept the two approved system-type constraints, not `nulls_distinct=False` (approved with the slice 1 plan).
- Removed the generated `stash/tests.py` and `stash/views.py` (approved with the plan). `stash/admin.py` holds a one-line docstring until slice 3, so ruff has no unused import.
- Migrations 0001 and 0002 applied on the development branch; the 7 types have ids 1–7 in sidebar order.
- The conditional constraint has a custom `violation_error_message`, so `full_clean()` says "A system type with this name already exists." instead of Django's generic text.
- Migration 0003 applied on the development branch. No separate `item_type` index: Django indexes every foreign key (confirm with `sqlmigrate` in slice 3).
- `Item.url` has `URLField`'s own validator plus an http/https-only one; `ftp://` fails the second.
- `stash/tests/conftest.py` holds `snippet_type`, `make_item` and `make_collection`, for reuse in steps 8, 9 and 18.
- URL tests set the URL after saving: Postgres refuses a 2,049-character value before `full_clean()` runs.
- Admin: owners by `raw_id_fields`; tags, inline collections/items and `ItemCollection` sides by `autocomplete_fields` (a search box). The item admin's URL field assumes `https`, Django 6.0's default, which silences its deprecation warning.
- `sqlmigrate` confirmed the 3 unique rules (one partial, `WHERE user_id IS NULL`), the 5 named indexes, `expires_at`, and the automatic foreign-key indexes, `item_type_id` included.
- `migrate stash zero` then `migrate stash` worked on the development branch; the 7 types came back as ids 1–7, since dropping the tables reset the counter.
- Browser check: collection and item created in the admin, linked through the inline, shown on both sides; deleting the used "link" type showed "Cannot delete item type". Test rows deleted afterwards.
- `G:\devstash\.claude\launch.json` gained a `devstash-backend` entry (outside the repo).

## Last step

All slices committed. Waiting for /feature review.
