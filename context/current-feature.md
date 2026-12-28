# Current Feature: Demo seed command

## Status

In Progress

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
- [ ] 2. Items, tags and links

## Notes

- Depends on step 7 (done).
- Decisions (approved 2026-12-28): 5 collections; all 18 items (fix "17" in the overview and roadmap at completion); no password in code; `demo@example.com`; 17 tags added; production guard.
- Runs on the Neon `development` branch only.
- Approved with the slice 1 plan: `--password` is checked with Django's password rules (`validate_password`); a rerun without `--password` keeps the existing password.
- Tests turn `DEBUG` on with an autouse fixture: Django and pytest-django run tests with it off, which the guard refuses.
- Ran on the development branch twice: one demo user, 5 collections. A weak `--password` (12345678) was refused with exit code 1.

## Last step

Branch feature/seed-demo created. Slice 1 committed. Slice 2 plan presented. Waiting for approval.
