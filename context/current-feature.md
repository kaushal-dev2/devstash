# Current Feature: Django skeleton

## Status

In Progress

## Spec

`context/features/django-skeleton-spec.md`

## Goals

- Django 5.2 project in `backend/`, Python 3.12, packages managed with uv (`pyproject.toml` + `uv.lock`)
- Settings from `.env` through django-environ; refuses to start without a secret key
- Connected to the Neon `development` branch
- Custom email `User` with `pro_until`, `editor_preferences`, `is_pro`, and admin support, created before the first `migrate`
- DRF defaults (session auth, signed-in users only, pages of 21) and Swagger at `/api/docs/`
- Public `/api/health/` that reports database status (200 or 503)
- pytest-django with `--reuse-db`, shared fixtures, and Ruff passing

## Slices

- [x] 1. Project and settings (no `migrate`)
- [x] 2. Custom User, first migration, `createsuperuser`
- [ ] 3. Tests

## Notes

- Decided: uv for packages (2026-12-28).
- drf-spectacular is set up now, not in step 40, so every endpoint is documented from the start.
- Slice 3 first checks that the Neon role can create the test database. If it can't, stop and decide together.
- Ruff keeps its default line length (88), as I asked.
- `requires-python` is `>=3.12,<3.13`, so uv and Vercel can't pick a newer Python.
- With an unreachable database, `runserver` stops at startup, so the 503 health response is tested in slice 3 with a simulated failure.
- `startapp` files `tests.py` and `views.py` removed: tests go in `accounts/tests/` (slice 3), views come with the profile (step 15).
- First `migrate` applied to the Neon development branch on 2026-12-28. The User table is fixed from here: change it only with new migrations.

## Last step

Slice 2 committed; superuser created and admin sign-in checked. Slice 3 plan presented. Waiting for approval.
