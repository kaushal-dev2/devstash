# Current Feature: Demo seed command

## Status

In Review

## Spec

`context/features/seed-demo-spec.md`

## Goals

- `seed_demo` management command; demo content in `stash/demo_data.py` with the MIT credit to DevStash
- Demo user `demo@example.com`, unusable password by default, `--password` to set one
- 5 collections, 18 items and 17 tags, with the links, pins, favourites and default types in the spec's tables
- Safe to rerun: deletes and recreates only the demo user's data, in one transaction; other users and system types untouched
- Every object passes `full_clean()` before saving
- Refuses when `DEBUG` is `False` unless `--allow-production`; clear error when the system types are missing
- pytest tests for all of the above; ruff and `makemigrations --check` pass

## Slices

- [x] 1. Command, user and collections
- [x] 2. Items, tags and links

## Notes

- Depends on step 7 (done).
- Decisions (approved 2026-12-28): 5 collections; all 18 items (fix "17" in the overview and roadmap at completion); no password in code; `demo@example.com`; 17 tags added; production guard.
- Runs on the Neon `development` branch only.
- Approved with the slice 1 plan: `--password` is checked with Django's password rules (`validate_password`); a rerun without `--password` keeps the existing password.
- Tests turn `DEBUG` on with an autouse fixture: Django and pytest-django run tests with it off, which the guard refuses.
- Ran on the development branch twice: one demo user, 5 collections. A weak `--password` (12345678) was refused with exit code 1.
- The 18 items were generated from DevStash's `seed.ts` by a parser script (scratchpad, not in the repo) and checked field by field: 0 mismatches.
- `pyproject.toml` ignores E501 in `stash/demo_data.py` only: the content is verbatim, and wrapping its lines would change it.
- Saves use `bulk_create` after `full_clean()`, which skips only the checks that cost a query each and can't fail here (linked rows exist, new UUIDs, unique rules after clearing). A rerun makes about 22 queries (a test allows at most 30); one save per row took about 10 s per run on Neon, and the test suite 7 minutes.
- `bulk_create` gives every row the same timestamp, so `keep_creation_order` spaces items and collections 1 ms apart in creation order with one `bulk_update`. Newest first is the reverse of the demo data (Lucide Icons first). This keeps the spec's "creation order", without back-dating.
- Ran twice on the development branch: 5 collections, 18 items, 17 tags, 18 links; nobody else's data. Admin checked: list order, a snippet's line breaks, tags, pin and collection link.

## Last step

Branch feature/seed-demo created. All slices committed. Waiting for /feature review.
