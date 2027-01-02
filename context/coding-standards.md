# Coding Standards

How code is written in this project. What to build is in `context/project-overview.md`; the order is in `context/roadmap.md`.

## General

- Use only the stack in the project overview. Ask before adding any new package, on either side.
- Check current docs with Context7 before using a library API. Don't rely on memory for Django, DRF, allauth, TanStack Query, Vite, Vercel or Razorpay.
- Make the smallest change that completes the slice. Don't refactor unrelated code.
- No commented-out code, no unused imports or variables, no `print()` or `console.log()` left behind.
- Keep functions under about 50 lines. Split them when they do more than one job.
- Comments explain *why*, not *what*. A `TODO` must name a roadmap row (`# TODO(S2): ...`).

---

## Python

- Python 3.12. Type hints on every function signature, including return types.
- Ruff for linting and formatting; its settings live in `backend/pyproject.toml`. Code must pass `ruff check` and `ruff format --check`.
- Naming: `snake_case` for functions, variables and modules; `PascalCase` for classes; `SCREAMING_SNAKE_CASE` for constants.
- Catch specific exceptions only. No bare `except:` and no `except Exception: pass`.
- Use `logging.getLogger(__name__)`. Never log secrets, tokens, passwords, signatures or file contents.
- Dependencies are managed with uv: listed in `backend/pyproject.toml`, with exact versions in `backend/uv.lock`. Both are committed. Test and lint tools go in the `dev` group (`uv add --dev`).

---

## Django

### Apps and layout

- Apps: `accounts`, `stash`, `ai`, `billing`. Settings and root URLs live in `config/`.
- Inside an app:

| File | Holds |
| --- | --- |
| `models.py` | Models, choices, constraints |
| `serializers.py` | DRF serializers: input validation and output shape |
| `views.py` | DRF views: thin, call services |
| `services.py` | Business logic that writes data or spans models (create item with tags, verify payment, import) |
| `urls.py` | The app's routes, included from `config/urls.py` |
| `admin.py` | Admin registration for every model |
| `providers/` | Swappable backends: `base.py` (a `Protocol`), one file per implementation |
| `tests/` | `test_<area>.py` files |

- Views stay thin: read the request, call a service or serializer, return a response. Logic longer than a few lines goes in `services.py`.

### Models

- Every model has `__str__` and a `Meta.ordering` where lists need one.
- Use `models.TextChoices` for fixed choices and `UniqueConstraint` (not `unique_together`) for uniqueness.
- Set `related_name` on every `ForeignKey` and `ManyToManyField` that is used in reverse.
- Use `on_delete` on purpose: `CASCADE` for owned data, `PROTECT` for item types, `SET_NULL` for optional links.
- Money is an integer in paise (`amount_paise`). Never use floats or `DecimalField` for amounts.
- Time: `USE_TZ = True`, store UTC, call `django.utils.timezone.now()`. Never `datetime.now()`.

### Queries

- Every queryset that returns user data starts from `request.user`, inside `get_queryset()`. Another user's object returns 404.
- List endpoints use `select_related` / `prefetch_related` and annotated counts. No queries inside loops.
- Item lists never load `StoredFile.data`; file bytes are read only by the download view.
- Expired items (`expires_at` in the past) are filtered out in one shared queryset method, not in each view.
- Writes that touch more than one row run in `transaction.atomic()`. Payment verification also uses `select_for_update()` on the `Payment` row.
- No raw SQL.

### Migrations

- `python manage.py makemigrations <app> --name <what_changed>`, then `migrate`. Commit migration files with the code that needs them.
- Data migrations use `RunPython` with a reverse function (or `RunPython.noop`).
- Before committing: `python manage.py makemigrations --check --dry-run` must report no changes.
- Never edit a migration that has run on the Neon `production` branch. Write a new one.

### Settings

- One `config/settings.py`, configured by environment variables through django-environ.
- Safe defaults: `DEBUG` defaults to `False`; secret keys have no defaults.
- Every new variable goes in `.env.example` (with a fake value) in the same commit, and in Vercel before deploy.
- Feature switches are settings: `AI_PROVIDER`, `PAYMENT_PROVIDER`, `EMAIL_VERIFICATION_REQUIRED`, free-tier limits.

### Swappable providers

AI, payments and file storage use the same pattern:

- `providers/base.py` defines a `typing.Protocol` (`AIProvider`, `PaymentProvider`, `FileStorage`).
- Each implementation is its own file (`none.py`, `mock.py`, `razorpay.py`, `postgres.py`).
- One factory function picks the implementation from settings (`get_payment_provider()`). Views and services call only the factory.
- Tests use a fake implementation, never the real service.

---

## Django REST Framework

- Use `ModelViewSet` or generic views with routers. Use `@action` for extra endpoints such as `toggle-favorite`.
- `IsAuthenticated` is the default permission. A public view sets `permission_classes = [AllowAny]` with a one-line comment saying why.
- Validation happens in serializers (`validate_<field>`, `validate`). Views don't validate.
- Use separate serializers when input and output differ (`ItemWriteSerializer`, `ItemSerializer`).
- Rate limits use `ScopedRateThrottle` with scope names defined in settings. Two exceptions: the upload and order throttles (`stash/throttles.py`, `billing/throttles.py`) count the user's rows in the database, because DRF's cache is separate on each Vercel instance (`docs/file-storage-plan.md`).
- Add `@extend_schema` to every custom action and non-model view, so Swagger stays correct.

### URLs and JSON

- URLs are lowercase, kebab-case, with a trailing slash: `/api/items/{id}/toggle-pin/`.
- JSON fields are `snake_case`. The TypeScript types use the same names; there is no case-conversion layer.
- Dates are ISO 8601 strings in UTC. The browser shows them in local time.

### Status codes and errors

| Situation | Status | Body |
| --- | --- | --- |
| Created | 201 | The new object |
| Deleted | 204 | Empty |
| Invalid input | 400 | DRF field errors: `{"field": ["message"]}` |
| Signed out | 403 | DRF's default with session auth |
| Another user's object | 404 | `{"detail": "Not found."}` |
| Business rule refused | 403 | `{"code": "pro_required" \| "limit_reached" \| "already_pro", "detail": "..."}` |
| Too many requests | 429 | DRF throttle message |
| Payment not captured yet | 409 | `{"code": "payment_pending", "detail": "..."}` |
| Payment provider not answering | 503 | `{"code": "payments_unavailable", "detail": "..."}` |
| Feature not switched on | 503 | `{"code": "ai_not_available", "detail": "..."}` |

- Business errors always carry a stable `code` the frontend can check, plus a human `detail`.
- Never return stack traces, SQL or secrets in a response.

---

## Auth and security

- All auth goes through django-allauth headless. Never write custom login, signup, token or password-reset code.
- Session cookies and CSRF stay on. Never use `csrf_exempt`. The only view without session auth is the Razorpay webhook (`authentication_classes = []`), which checks its signature instead.
- Uploads: check size first, detect the type from the file's content, and match it against the allow-list.
- File responses follow the File Storage rules in the project overview: owner only, `nosniff`, and `attachment` for anything that isn't an allowed image.
- Payment code follows the Payments Skeleton safety rules: refuse `rzp_live_` keys, verify on the server, and never trust an amount from the browser.

---

## TypeScript

- Strict mode. No `any`; use `unknown` and narrow it.
- An interface for every API response and request body, in `src/types/<resource>.ts`, matching the serializer fields exactly.
- Props get an interface named `<Component>Props`.
- Let TypeScript infer obvious types; write types for function parameters and exported functions.

---

## React

- Function components and hooks only. One job per component.
- Reusable logic goes in a custom hook.
- Don't fetch data in `useEffect`. Server data always comes from TanStack Query.
- Forms use controlled inputs with `useState`. Client checks are basic (`required`, `maxLength`); the server's validation is the source of truth, and its field errors are shown under the matching fields.
- Route guards (`RequireAuth`) are for user experience only. Never hide a security check in the frontend.

### Data fetching

- `src/api/client.ts` is the only file that calls `fetch`. It sends cookies, adds the `X-CSRFToken` header on unsafe methods and turns error responses into a typed `ApiError` carrying `status`, `code` and field errors.
- One hook file per resource in `src/hooks/` (`useItems.ts` exports `useItems`, `useItem`, `useCreateItem`, ...).
- Query keys come from one `queryKeys` object, never inline arrays.
- After a mutation, invalidate the related query keys. No manual refetching or copying server data into local state.
- Toasts (sonner): success on create, update and delete; an error toast for anything that isn't a field error.

### Money and dates

- Prices come from `/api/billing/plans/` in paise. Format them with `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
- Never hard-code a price in the frontend.

---

## Tailwind CSS v4 and UI

**Tailwind v4 uses CSS-based configuration.**

- **Do not** create `tailwind.config.js` or `tailwind.config.ts` (those are v3).
- Theme values live in `src/index.css` under `@theme`, as CSS custom properties.

```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(50% 0.2 250);
}
```

- Tailwind for all styling. Use shadcn/ui components first; combine classes with the `cn()` helper.
- No inline `style` attributes, except for values computed at runtime (such as a type's color).
- Dark mode first; light mode is optional.
- Icons come from lucide-react.

---

## Frontend files and naming

| What | Where | Name |
| --- | --- | --- |
| Pages | `src/pages/` | `ItemsPage.tsx` |
| Components | `src/components/<feature>/` | `ItemCard.tsx` |
| shadcn components | `src/components/ui/` | As generated |
| Hooks | `src/hooks/` | `useItems.ts` |
| API client | `src/api/` | `client.ts` |
| Types | `src/types/` | `item.ts` |
| Helpers | `src/lib/` | `format.ts` |

- Components and pages: `PascalCase`. Functions and variables: `camelCase`. Constants: `SCREAMING_SNAKE_CASE`. Types and interfaces: `PascalCase`, no `I` prefix.
- Ported DevStash files keep their MIT copyright notice at the top.

---

## Testing

### Backend (pytest + pytest-django)

- Tests live in `<app>/tests/test_<area>.py`. Shared fixtures (`user`, `other_user`, `client_for(user)`) live in `backend/conftest.py`.
- Every endpoint has at least these tests:
  1. It works for the owner.
  2. A signed-out request is refused.
  3. User B gets 404 reading, editing or deleting user A's object.
  4. Invalid input returns 400 with field errors.
- Also test free-tier limits, Pro gating, throttles, expiry and the payment signature (good and bad).
- `conftest.py` switches to a fast password hasher for every test. Never copy that setting into `config/settings.py`.
- External services are never called in tests. Use the fake providers, and `unittest.mock.patch` for anything else.
- Time-dependent code calls `timezone.now()`; tests patch it to a fixed time.
- To test a model's `full_clean()` errors, build or change the object in memory (`Item(...)`, or set the field after saving). Don't save invalid values first: the database may refuse them (for example a value longer than the column) before Django's validation runs.
- `uv run pytest` reuses the test database (`--reuse-db` is set in `pyproject.toml`). Run `uv run pytest --create-db` after changing migrations.

### Frontend (Vitest + React Testing Library)

- Test files sit next to the source: `useItems.test.ts`, `ItemCard.test.tsx`.
- Test hooks, helpers and key components (forms, dialogs, the drawer). Mock `src/api/client.ts`, not `fetch`.
- Query the DOM by role and visible text (`getByRole`, `getByText`), not by CSS class.

### End to end (Playwright)

- Tests live in `frontend/e2e/` and run against local `runserver` + Vite on the Neon development branch.
- `npm run e2e` starts its own Django (port 8010) and Vite (port 5183, proxying to 8010 through `DJANGO_URL`), so the dev servers on 8000 and 5173 can keep running. Its Vite uses its own cache folder (`E2E_CACHE_DIR`), since Vite 8 allows one dev server per cache. Chromium only.
- Each test signs up a fresh user with `registerFreshUser` (`e2e-<hex>@example.com`), so tests never share data. After the run, `manage.py delete_e2e_users` deletes those users; it matches only that exact pattern.
- E2E runs with `EMAIL_VERIFICATION_REQUIRED=False`, set on its own Django process (`.env` is untouched); pytest covers verification.
- Use role and label locators and Playwright's waiting assertions; no fixed sleeps. Before typing into Monaco, wait for its "Content" input to have focus.
- A failing test leaves a screenshot and trace in `frontend/test-results/` and a report in `frontend/playwright-report/` (both git-ignored).
- On a new machine, run `npx playwright install chromium` once in `frontend/`.

---

## Checks before every commit

All of these must pass. If one fails, fix it before committing.

**Backend** (in `backend/`):

```powershell
uv run ruff check .
```

```powershell
uv run ruff format --check .
```

```powershell
uv run python manage.py makemigrations --check --dry-run
```

```powershell
uv run pytest
```

**Frontend** (in `frontend/`):

```powershell
npm run lint
```

```powershell
npm run test
```

```powershell
npm run build
```

`npm run build` also type-checks the code (`tsc -b`) before the Vite build. Playwright runs at the end of a feature, not on every commit.

### CI

- `.github/workflows/ci.yml` runs on every push and on pull requests into `main`, with three jobs:
  - `backend`: the four backend checks above
  - `frontend`: the three frontend checks
  - `e2e`: Playwright, only after both pass
- CI uses a throwaway Postgres 18 container and fake values written in the workflow (`DJANGO_DEBUG=True`, as locally). It never reaches Neon and reads no GitHub secrets. Keep it that way: a new setting gets a fake value in the workflow, not a secret.
- A failed E2E run keeps the Playwright report as a `playwright-report` artifact for 7 days.
- CI reports; it doesn't block merges or Vercel deploys. Check the run (`gh run list --branch <branch>`) before merging a branch.
- Actions are pinned to major tags (`@v7`); `astral-sh/setup-uv` publishes exact versions only, so it's pinned to one.
