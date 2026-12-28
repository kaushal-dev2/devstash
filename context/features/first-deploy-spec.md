# First production deploy on Vercel

Roadmap step 11. It closes Phase 3 (gate: live on Vercel, migrations clean).

## Why

So far the app runs only on my machine. This step puts it online at one Vercel address, with React and Django on the same origin and Neon's `production` branch behind it, so the portfolio has a live link and every later step can be checked in production.

## Spec sections to read

- `docs/deploy-plan.md`: all of it. This spec follows its "Recommended approach" and starts with its "To test first" list.
- `project-overview.md`: Hosting and Deployment (with Deployment rules) and Architecture.

## Requirements

### Production settings (`backend/config/settings.py`)

- **Static files:**
  - `STATIC_ROOT = BASE_DIR / "staticfiles"`
  - `FRONTEND_BUILD_DIR = BASE_DIR / "frontend_build"`
  - `STATICFILES_DIRS = [FRONTEND_BUILD_DIR]` only when that folder exists
  - Keep Django's default static storage (see the deploy plan, question 3).
- **Neon connection options** on the default database: `CONN_MAX_AGE = 300`, `CONN_HEALTH_CHECKS = True`, `DISABLE_SERVER_SIDE_CURSORS = True`. These come from Neon's Django guide, because the production URL goes through the pooler.
- **HTTPS settings** in one `if not DEBUG:` block (see Decisions):
  - `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`
  - `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE` and `CSRF_COOKIE_SECURE` set to `True`
  - `SECURE_HSTS_SECONDS = 3600` and `SECURE_HSTS_INCLUDE_SUBDOMAINS = True`. No preload: `security.W021` is silenced, because a `vercel.app` address can't join the preload list (changed in the slice 1 plan, since `check --deploy` warns without these).
- **`LOGGING`:** a console handler at `INFO` for the `django` logger, so errors show in Vercel's logs when `DEBUG` is off.
- **`python manage.py check --deploy --fail-level WARNING`** passes with production-like environment variables (`DJANGO_DEBUG=False`, a 50+ character key, a real host). Those variables are set for that one command only.

### The catch-all view (`backend/config/views.py`, `config/urls.py`)

- **`FrontendView`** returns `FRONTEND_BUILD_DIR / "index.html"` with `Cache-Control: no-cache`. If the file doesn't exist, it returns a 404 saying the frontend isn't built.
- **The route** is mounted last, at `re_path(r"^(?!(?:api|_allauth|admin|static)(?:/|$)).*$", ...)`. Unknown `/api/...` paths keep Django's 404, and `/admin` and `/api` without the slash aren't caught either (stricter than first planned, changed in slice 1).

### The build (`backend/`, `frontend/`)

- **`backend/build_frontend.sh`:** `set -euo pipefail`, then `cd ../frontend`, `npm ci` and `npm run build`.
- **`backend/pyproject.toml`:** `[tool.vercel.scripts] build = "bash build_frontend.sh"`
- **`frontend/vite.config.ts`:**
  - `build.outDir` is `'../backend/frontend_build'`, with `emptyOutDir: true`.
  - `base` is `'/static/'` for builds only (see Decisions), so `npm run dev` stays at `localhost:5173/`.
- **`backend/vercel.json`:** `"regions": ["sin1"]` and `"git": { "deploymentEnabled": { "*": false, "main": true } }`, so only `main` deploys.
- **`.gitignore`** gets `backend/frontend_build/`.
- **`.env.example`:** its comments say production uses Neon's pooled URL and local development the direct one.

### The deploy (done together, step by step)

1. **I create a Vercel account** if I don't have one, and sign in with GitHub. **I import `kaushal-dev2/devstash`** with Root Directory `backend/`.
2. **I add the 4 Production variables** in Vercel:
   - `DJANGO_SECRET_KEY`, newly generated
   - `DJANGO_DEBUG=False`
   - `DJANGO_ALLOWED_HOSTS`, set to the production domain
   - `DATABASE_URL`, Neon `production` with the pooled connection

   Preview and Development get none.
3. **Migrations on Neon `production`,** over the direct URL, before the first deploy that needs them (see Decisions).
4. **Deploy from `main`,** then work through the deploy plan's "To test first" list. Fix anything found, in this step.
5. **A production superuser,** for the admin check (see Decisions).

### Docs

- **`docs/deploy-plan.md`:** each "To test" item gets its result. The plan's line about Vite `base` in dev is corrected.
- **`project-overview.md`:**
  - Hosting and Deployment gets the live URL.
  - The Open Question "can the Django build also build the React app?" gets its answer.

## Out of scope

- A custom domain (step 41) and real email (stretch S7).
- Automated migrations or a GitHub Action (the deploy plan recommends running them by hand for now).
- Demo data in production: `seed_demo` stays dev-only for now.
- Sign-in for normal users (step 12). Until then the live dashboard says "You're signed out." and the dev sign-in page doesn't exist, because `DEBUG` is off.
- Preview deployments with their own Neon branch.
- Making the repo public.

## Acceptance criteria

- [ ] `https://<project>.vercel.app/api/health/` returns `{"status": "ok", "database": "ok"}` from Neon `production`.
- [ ] `/` and `/dashboard` load React from `/static/assets/...`. Refreshing `/items/snippets` still loads React, not a 404.
- [ ] Signed out, `/dashboard` shows "You're signed out.", and its API calls return 403.
- [ ] `/admin/` shows its login page with styles. Signing in as the production superuser works over HTTPS, which proves CSRF and secure cookies.
- [ ] `/api/docs/` loads Swagger with the 4 endpoints.
- [ ] `python manage.py migrate --check` reports nothing to apply on `production`, and `production` holds the 7 system types.
- [ ] `check --deploy --fail-level WARNING` passes with the production settings.
- [ ] The function runs in `sin1`, and the build log shows `uv.lock` being used and the React build succeeding.
- [ ] Every item in the deploy plan's "To test first" list has a result written in `docs/deploy-plan.md`.
- [ ] `uv run pytest` passes, with new tests for `FrontendView`:
  - a page route gets `index.html`
  - `/api/unknown/` still gets a 404
  - a missing build gets a 404
- [ ] The frontend checks pass. `npm run dev` still serves at `http://localhost:5173/`.

## Slices

1. **Production settings and the catch-all view:**
   - the static, Neon and HTTPS settings, and `LOGGING`
   - `FrontendView` and its route, with tests
   - `check --deploy` clean locally
   - the `.env.example` comments
2. **The build:**
   - `build_frontend.sh`, the `pyproject.toml` hook, Vite's `outDir` and `base`, `vercel.json`, `.gitignore`
   - checked locally: run the build script, `collectstatic`, then `runserver` with the build present. `/dashboard` serves the built `index.html` and the assets come from `/static/`.
3. **The deploy, together:**
   - the steps under "The deploy" above
   - the To test list
   - fixes for anything found
   - the docs updates

## Depends on

- 10 (done): the deploy plan.
- The private GitHub repo `kaushal-dev2/devstash` (done).

## References

- `docs/deploy-plan.md`
- Vercel: Django guide, Python runtime, Root Directory, environment variables, function regions (links in the deploy plan's Sources)
- Neon: Django guide, connection pooling
- Django: deployment checklist

## Decisions (approved 2026-12-28)

1. **The HTTPS settings turn on with `not DEBUG`.** The slice 2 local check keeps `DEBUG` on, and `check --deploy` covers the production settings.
2. **Vite `base` is `'/static/'` for builds only** (`command === 'build'`), so `npm run dev` stays at `localhost:5173/`. This corrects the deploy plan.
3. **You run `migrate` and `createsuperuser` against `production`** in your own terminal, with the direct URL set for that one command. I give the commands and never see the URL or the password.
4. **A production superuser:** yes, with your own email and a new strong password.
5. **The production domain:** `DJANGO_ALLOWED_HOSTS` gets the exact domain Vercel shows after the import, then a redeploy.
