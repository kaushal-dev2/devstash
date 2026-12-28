# Current Feature: Core models

## Status

In Progress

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
- [ ] 2. Collections and items
- [ ] 3. Admin and migration checks

## Notes

- Depends on step 2 (done). Phase 2 gate passed with step 6.
- Decisions (approved 2026-12-28): three migration files, one per slice; `ItemType.user` added now; reversing the data migration deletes the 7 types; URL rules on the model.
- Migrations run on the Neon `development` branch only. Run `uv run pytest --create-db` after each new migration.
- `StoredFile` and the expired-items queryset wait for step 30.
- Kept the two approved system-type constraints, not `nulls_distinct=False` (approved with the slice 1 plan).
- Removed the generated `stash/tests.py` and `stash/views.py` (approved with the plan). `stash/admin.py` holds a one-line docstring until slice 3, so ruff has no unused import.
- Migrations 0001 and 0002 applied on the development branch; the 7 types have ids 1–7 in sidebar order.
- The conditional constraint has a custom `violation_error_message`, so `full_clean()` says "A system type with this name already exists." instead of Django's generic text.

## Last step

Slice 1 committed. Slice 2 plan presented. Waiting for approval.
