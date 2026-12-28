# Django skeleton

Roadmap step 2.

## Why

Every backend feature needs a running Django project with settings read from `.env`, a connection to the Neon development branch, the custom email User model and a working test setup. The User model has to exist before the first `migrate`.

## Spec sections to read

- `project-overview.md`: Development Environment, Tech Stack, Data Model (User model only), API Design (health check and API rules), Project Structure, Critical Development Rules

## Requirements

- `backend/` holds the Django project: `manage.py`, a `config/` package (settings, urls, wsgi, asgi) and an `accounts` app.
- Python 3.12, pinned in `backend/.python-version`.
- Dependencies and tool settings (Ruff, pytest) live in `backend/pyproject.toml`, managed with uv. `backend/uv.lock` pins exact versions and is committed. Test and lint tools go in uv's `dev` dependency group.
- Packages: Django 5.2 LTS, Django REST Framework, drf-spectacular, django-environ, psycopg (binary build), pytest, pytest-django and Ruff. Check current versions with Context7 before installing.
- Settings come from environment variables through django-environ, using the names in `.env.example`. The `.env` file is read from the project root. `DEBUG` defaults to `False`, and the secret key and database URL have no defaults.
- `TIME_ZONE = "UTC"` and `USE_TZ = True`.
- `DATABASE_URL` points at the Neon `development` branch, using the direct connection.
- Custom User model `accounts.User`:
  - Email as the login, with no username field.
  - `pro_until` (nullable datetime) and `editor_preferences` (JSON, default `{}`), plus an `is_pro` property.
  - A `UserManager` with `create_user` and `create_superuser` by email.
  - `AUTH_USER_MODEL = "accounts.User"`, set before the first `migrate`.
  - Registered in the Django admin, with email as the identifier in list, search and forms.
- DRF settings:
  - Session authentication.
  - `IsAuthenticated` as the default permission.
  - `PageNumberPagination` with a page size of 21.
  - drf-spectacular as the schema class.
- `GET /api/health/` is public:
  - With a working database, it returns 200 and `{"status": "ok", "database": "ok"}`.
  - If the database can't be reached, it returns 503 and `{"status": "error", "database": "unreachable"}`.
- `/api/schema/` serves the OpenAPI schema and `/api/docs/` serves Swagger UI.
- Admin at `/admin/`.
- pytest-django runs with `--reuse-db`. Shared fixtures live in `backend/conftest.py`: `user`, `other_user` and `api_client`.

## Out of scope

- allauth, sign-up and login (step 12).
- CORS, production security settings, static files and Vercel configuration (steps 10 and 11).
- Item, collection, tag and type models (step 7).
- Any frontend code (step 3).

## Acceptance criteria

- [x] `python manage.py runserver` starts with no errors.
- [x] `http://localhost:8000/api/health/` returns `{"status": "ok", "database": "ok"}`.
- [x] The first migration creates `accounts_user` on the Neon `development` branch. I can confirm this in Neon's table view.
- [x] `python manage.py createsuperuser` asks for an email, not a username, and I can sign in at `/admin/` with it.
- [x] `http://localhost:8000/api/docs/` shows Swagger UI with the health endpoint.
- [x] `pytest` passes, with tests for:
  - `create_user`, which needs an email and stores the password hashed
  - `create_superuser`
  - `is_pro`, before and after `pro_until`
  - the health endpoint, in both the ok and unreachable cases
- [x] A second `pytest` run reuses the test database.
- [x] `ruff check .`, `ruff format --check .` and `python manage.py makemigrations --check --dry-run` all pass.
- [x] Removing `DJANGO_SECRET_KEY` from the environment makes Django fail to start with a clear error.

## Slices

1. **Project and settings:**
   - the venv, `pyproject.toml` and lock file, `startproject`
   - settings from `.env`, DRF and drf-spectacular settings
   - `/api/health/` and `/api/docs/`
   - Ruff config
   - **No `migrate` in this slice.**
2. **Custom User:**
   - the `accounts` app, `User` and `UserManager`
   - admin registration, `AUTH_USER_MODEL`
   - the first `makemigrations` and `migrate` on the development branch
   - `createsuperuser`
3. **Tests:**
   - pytest-django config with `--reuse-db`
   - `conftest.py` fixtures
   - the tests listed under the acceptance criteria

## Depends on

- 1 (done)

## References

- Django: [custom User model](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/#substituting-a-custom-user-model)
- django-environ, DRF, drf-spectacular and pytest-django docs, through Context7

## Open questions

1. ~~Install tool~~ **Decided 2026-12-28: uv.** Dependencies live in `pyproject.toml` and `uv.lock`, both of which Vercel's Python runtime reads.
2. **Test database:** pytest-django creates `test_neondb` on the development branch. This needs the `neondb_owner` role to be allowed to create databases. Slice 3 checks this first, and if it fails, we stop and decide together.
