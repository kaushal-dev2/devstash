# Auth phase 1: register, sign in and sign out

Roadmap step 12.

## Why

The API already refuses anyone who isn't signed in, but the only way to sign in is a development page (`/api/dev-auth/`) or the admin. This step adds real accounts: anyone can register with an email and password, sign in and sign out, locally and on the live site. Every later feature needs a real signed-in user.

## Spec sections to read

- `project-overview.md`: Scope (A. Accounts), Architecture, API Design (the `/_allauth/` row and API rules), Email (Console Only), Frontend (Routes and Rules)
- `docs/deploy-plan.md`: section 5 (migrations by hand)

## Requirements

### Backend: allauth headless (`backend/`)

- **Package:** `django-allauth[headless]`, latest 65.23.x (65.23.4, released 2026-12-27; supports Django 5.2 and Python 3.12). Installed with `uv add "django-allauth[headless]"`. The `[headless]` extra is required.
- **Settings** (`config/settings.py`), from allauth's quickstart and headless installation pages:
  - `INSTALLED_APPS` adds `allauth`, `allauth.account` and `allauth.headless`.
  - `MIDDLEWARE` adds `allauth.account.middleware.AccountMiddleware` after `MessageMiddleware`.
  - `AUTHENTICATION_BACKENDS = ["django.contrib.auth.backends.ModelBackend", "allauth.account.auth_backends.AuthenticationBackend"]`. `ModelBackend` stays so the admin login keeps working.
  - Email-only accounts: `ACCOUNT_LOGIN_METHODS = {"email"}`, `ACCOUNT_SIGNUP_FIELDS = ["email*", "password1*"]` and `ACCOUNT_USER_MODEL_USERNAME_FIELD = None`. Our User has no username.
  - `ACCOUNT_EMAIL_VERIFICATION = "none"` for now. Step 13 adds verification and the `EMAIL_VERIFICATION_REQUIRED` switch.
  - `HEADLESS_ONLY = True`, so allauth's own HTML pages are never served. React has the forms.
  - `EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"`. Nothing is sent yet, but if allauth ever tries to send an email, it is printed to the log instead of failing on a missing SMTP server.
- **URLs:** `path("_allauth/", include("allauth.headless.urls"))` goes before the catch-all. The catch-all already skips `_allauth/`. `allauth.urls` isn't included: with `HEADLESS_ONLY` and no social accounts, nothing needs it until GitHub sign-in (step 14).
- **Browser endpoints used** (under `/_allauth/browser/v1/`):
  - `GET auth/session`: the current user, or 401 when signed out
  - `POST auth/login`: email and password
  - `POST auth/signup`: email and password
  - `DELETE auth/session`: sign out

  The allauth docs list these only in their OpenAPI page, which wouldn't load. **Slice 1 checks the exact request and response shapes against the installed package's source** before any frontend code depends on them. This includes the `user` fields and the error format (`{"status": 400, "errors": [{"code", "param", "message"}]}`).
- **CSRF cookie:** the allauth docs don't say how a single-page app gets the `csrftoken` cookie before its first POST. Slice 1 checks this in the package source. If no allauth endpoint sets it, `GET auth/session` alone isn't enough, so a small `ensure_csrf_cookie` view is added. Its name and path are decided in the slice plan.
- **Remove the development sign-in page:** the `DEBUG`-only `/api/dev-auth/` route in `config/urls.py`, its `TODO(12)` and its test.

### Backend: case-insensitive unique email (`backend/accounts/`)

Found in the step 2 review: `Ana@Example.com` and `ana@example.com` can be two different users today.

- **Lowercase on save:** `User.save()` lowercases and trims `email`. This covers the admin, `createsuperuser`, the manager and allauth signup.
- **Constraint:** `UniqueConstraint(Lower("email"), name="accounts_user_email_ci_unique")`. The database refuses a second account whose email differs only in case, even if code skips `save()`.
- **Sign-in ignores case:** `UserManager.get_by_natural_key()` lowercases the email, so the admin login accepts `Kaushal@Dev.com`. allauth's email login must also ignore case; a test checks both.
- **Migration** `accounts/migrations/0002_...`:
  1. A `RunPython` step lowercases existing emails, with `RunPython.noop` to reverse.
  2. Then the constraint is added.

  If two existing users differ only by case, the migration fails with a clear message rather than merging them. The development and production databases have none that I know of.

### Frontend: session and forms (`frontend/src/`)

- **Types:** `types/auth.ts` holds the session user, matching allauth's `user` object as slice 1 confirms it. `types/user.ts` and `MOCK_USER` stop being used by the app.
- **Errors:** allauth errors (`errors: [{param, message}]`) become the same `ApiError.fieldErrors` the forms already understand, keyed by `param`. Errors without a `param` become the form's general error. `api/client.ts` stays the only file that calls `fetch`.
- **Hooks:** `hooks/useAuth.ts` exports these:
  - **`useSession`:** a TanStack Query query on `queryKeys.auth.session`. A 401 means "signed out" and returns `null`; it isn't an error.
  - **`useSignIn` and `useSignUp`:** mutations. After success they set the session, so the app knows the user at once.
  - **`useSignOut`:** clears the whole query cache, so the next user never sees the previous user's data.
- **Pages,** adapted from DevStash's `sign-in-form.tsx` and `register-form.tsx` (MIT notice kept):
  - **`/sign-in`:** email and password, a "Create an account" link and a submit button that's disabled while sending.
  - **`/register`:** email, password and confirm password.
    - Confirm password is checked in the browser only. allauth takes one password.
    - Django's password rules run on the server, and their messages show under the password field.

  Field errors show under their fields, and a general error shows above the button (`role="alert"`). GitHub, forgot-password and the "emails aren't delivered" notice come in steps 13 and 14.
- **After signing in or registering:** go to `?next=` if it's a safe in-app path, otherwise to `/dashboard`.
  - **A safe path** starts with `/` but not `//`, and has no scheme. So `?next=https://evil.example` goes to `/dashboard`.
  - **A signed-in user** who opens `/sign-in` or `/register` is sent to `/dashboard`.
- **`RequireAuth`:** wraps the dashboard layout route. While the session loads, it shows a small loading state. Signed out, it redirects to `/sign-in?next=<current path>`. This is for user experience only; the API stays the real protection (`IsAuthenticated`, already the default).
- **Layout:**
  - The sidebar user menu shows the signed-in user's email, replacing `MOCK_USER` and its `TODO(12)`.
  - **Sign out** in the user menu works and goes to `/sign-in`.
  - The dashboard's 403 message links to `/sign-in` instead of the development page. Its `TODO(12)` goes.
- **UI components:** shadcn's `input` and `label`, added with the shadcn CLI (`npx shadcn add input label`). This adds files in `components/ui/` only, using the `radix-ui` package already installed. If the CLI wants a new npm package, stop and ask.

### Production

- **Migrate before deploying:** allauth's tables and `accounts.0002` must be on Neon `production` **before** `main` is pushed. You run `migrate` in your own terminal with the direct URL, as in step 11. The migrations only add things, so the current live code keeps working on the new schema.
- **After the push,** register and sign in on the live site.

## Out of scope

- Email verification, password reset, and the "emails aren't delivered" notice (step 13)
- Sign in with GitHub (step 14)
- `/api/me/`, profile, change password and delete account (step 15)
- Tuning rate limits (step 16)
  - allauth's default limits are on from this step. They use Django's default per-process memory cache, so on Vercel they're weak across instances. Step 16 decides the cache.
- A name field on the user. Accounts are email only for now (see Decisions).
- Toasts (sonner is a new package; see Decisions)
- Playwright tests (step 28)
- Sign in and register links on the homepage (step 38)

## Acceptance criteria

- [ ] Locally, a new user can register at `/register`, lands on `/dashboard` signed in, and sees an empty dashboard with their email in the user menu.
- [ ] Sign out from the user menu goes to `/sign-in`. `/dashboard` then redirects to `/sign-in?next=/dashboard`, and signing in returns there.
- [ ] Wrong password, an unknown email, a too-short or common password, an existing email and mismatched passwords each show a clear message under the right field or above the button.
- [ ] `?next=https://example.com` after sign-in goes to `/dashboard`, not off-site.
- [ ] `demo@example.com` (from `seed_demo`) signs in through `/sign-in` and sees the 18 demo items.
- [ ] Registering `Ana@Example.com` stores `ana@example.com`. Registering `ANA@example.com` afterwards is refused. Signing in as `ANA@EXAMPLE.COM` works.
- [ ] The database refuses a case-variant duplicate even without `save()` (a test using `bulk_create` or `update`).
- [ ] The admin login still works, with any email case.
- [ ] `/api/dev-auth/` is gone in every mode.
- [ ] Signed out, every `/api/` endpoint except health, schema and docs still returns 403.
- [ ] Backend tests cover signup, login, session, logout, case handling, the migration's lowercasing and the CSRF cookie. `uv run pytest` passes.
- [ ] Frontend tests cover `useSession` (401 → `null`), `RequireAuth` redirects, the sign-in and register forms (field errors, disabled while sending), safe `next`, and sign-out clearing the cache. `npm run test` passes.
- [ ] All checks before every commit pass. `check --deploy --fail-level WARNING` stays clean.
- [ ] After `production` is migrated and `main` is pushed, registering and signing in work on `https://devstash-five-pearl.vercel.app` over HTTPS.

## Slices

1. **Backend accounts:**
   - allauth headless installed and configured, endpoints and CSRF cookie confirmed from the package source
   - lowercase email with its constraint and migration
   - `/api/dev-auth/` removed
   - pytest tests through Django's test client
2. **Sign-in and register pages:**
   - the auth types, error mapping and hooks
   - `input` and `label` components
   - `/sign-in` and `/register` with field errors and safe `next`
   - Vitest tests
3. **Guard and layout, then a live check:**
   - `RequireAuth`, the real user in the menu, sign out, the 403 link
   - the whole flow checked in the browser locally
   - then the production migration (you) and the live check after the push, at completion

## Depends on

- 11 (done)

## References

- DevStash: `src/components/auth/sign-in-form.tsx`, `register-form.tsx`, `src/app/(auth)/layout.tsx`
- allauth docs (checked 2026-12-28):
  - [quickstart](https://docs.allauth.org/en/latest/installation/quickstart.html)
  - [headless installation](https://docs.allauth.org/en/latest/headless/installation.html)
  - [headless configuration](https://docs.allauth.org/en/latest/headless/configuration.html)
  - [account configuration](https://docs.allauth.org/en/latest/account/configuration.html)
  - [rate limits](https://docs.allauth.org/en/latest/common/rate_limits.html)
  - [PyPI](https://pypi.org/project/django-allauth/)
- `docs/deploy-plan.md`, section 5

## Decisions (approved 2026-12-28)

1. **Add `django-allauth[headless]`** (65.23.x).
2. **Email verification is off (`"none"`)** until step 13.
3. **No name field.** Accounts are email only, and the menu shows the email.
4. **General form errors show inline** (`role="alert"`). Sonner waits for step 20.
5. **You run the production migration** in your own terminal before the push, as in step 11.
