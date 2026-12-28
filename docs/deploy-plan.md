# Deploy plan: one Vercel project

Research for roadmap step 10, from `context/research/vercel-deploy-research.md`. Step 11 (the first production deploy) follows this plan. Docs checked on 2026-12-28.

**In short:** one Vercel project with Root Directory `backend/`. A build script in `backend/pyproject.toml` builds React into `backend/frontend_build/`. Vercel's automatic `collectstatic` puts it on the CDN under `/static/`, and a catch-all Django view returns its `index.html` for page routes. The app talks to Neon's `production` branch through the pooled connection. Migrations run by hand over the direct connection, before the deploy. Previews get no production variables. Region: Singapore for both. Cost: ₹0.

Three things the docs don't settle, and step 11 tests first:
- whether `npm` runs in a Python project's build
- the order of the build script and `collectstatic`
- whether files outside `backend/` end up in the function

Every **To test** is listed at the end.

---

## Answers

### 1. How zero-config Django works

- **Detection:** Vercel finds `manage.py` "in the root or an immediate subdirectory" (Python runtime page). It reads `DJANGO_SETTINGS_MODULE` from `manage.py`, then the entrypoint from `WSGI_APPLICATION` or `ASGI_APPLICATION`, preferring ASGI when both are set (Django guide). We set only `WSGI_APPLICATION = "config.wsgi.application"`, so it uses WSGI.
- **Root Directory: set it to `backend/`** (Settings → Build and Deployment → Root Directory). Then `pyproject.toml`, `uv.lock` and `manage.py` all sit at the root Vercel looks at. Builds can still read files outside the root directory by default, through "Include files outside the root directory in the Build Step" (Configure a Build), so `../frontend` stays reachable.
- **Dependencies:** "Define dependencies in pyproject.toml (with or without a uv.lock), requirements.txt, or a Pipfile" (Python runtime page). No `requirements.txt` is needed.
  - **To test:** whether Vercel installs from `uv.lock` (exact versions) and whether it skips the `dev` group.
- **Python:** the default is 3.12, and 3.12 to 3.15 are supported. Ours is pinned twice, by `requires-python = ">=3.12,<3.13"` and by the root `.python-version` (`3.12`). With Root Directory `backend/`, the `pyproject.toml` pin is the one Vercel reads.

### 2. Building React inside the Django build

- **The hook:** `[tool.vercel.scripts]` `build = "..."` in `pyproject.toml`. It "runs after dependencies are installed and before Vercel deploys your application" (Django guide). A Build Command set in the dashboard or `vercel.json` overrides it.
- **Node:** the build image is Amazon Linux 2023 with Node.js 22, 24 and 26 and Python 3.12 to 3.15 preinstalled (Build image page). The page doesn't say whether `npm` is on the PATH for a Python project. **To test first.**
- **Recommended build script:** `backend/build_frontend.sh`, called from `pyproject.toml`. It runs `npm ci` and `npm run build` in `../frontend`.
- **Output inside `backend/`:** Vite writes to `backend/frontend_build/`, not `frontend/dist/`. Files inside the Root Directory are more likely to be in the function bundle, and the catch-all view must read `index.html` at runtime. **To test:** whether files outside `backend/` reach the function.
- **Ordering:** the guide doesn't say whether `collectstatic` runs before or after the build script. If it runs first, the React files won't be collected. **To test.** If so, the fix is for the build script to run `python manage.py collectstatic --noinput` itself after the Vite build.

### 3. Static files

- **What Vercel does:** "Vercel automatically runs `collectstatic` during the build" when `STATIC_ROOT` is set, and serves the files from its CDN at `STATIC_URL` (Django guide).
- **WhiteNoise isn't needed.** The CDN serves static files in production, and WhiteNoise only matters under `vercel dev`.
- **Settings:**
  - `STATIC_ROOT = BASE_DIR / "staticfiles"` (already in `.gitignore`)
  - `STATICFILES_DIRS = [BASE_DIR / "frontend_build"]`, only when that folder exists. Otherwise local `runserver` and the tests warn that the folder is missing.
- **Vite `base: "/static/"`:** Vite rewrites the asset URLs in `index.html`, CSS and JavaScript imports to start with the base (Vite build guide). So `/static/assets/index-<hash>.js` reaches Django's `STATIC_URL`. **Correction (step 11):** the dev server does use `base`, so `npm run dev` would move to `localhost:5173/static/`. The config sets `base` only for builds: `base: command === 'build' ? '/static/' : '/'`.
- **Keep Django's default static storage for now.**
  - Vite already gives its files hashed names.
  - `ManifestStaticFilesStorage` raises `ValueError` at runtime for any file missing from its manifest, and it rewrites `url()` in CSS, which can break on Vite's output.
  - The admin's and Swagger's static files then have no cache-busting, which is acceptable for a portfolio.
  - **To test later**, if CDN caching causes stale admin CSS.

### 4. The catch-all view

- **The route:** add it last in `config/urls.py`, as a `re_path` that skips the reserved prefixes: `^(?!(?:api|_allauth|admin|static)(?:/|$)).*$`. (Step 11 changed it from `^(?!api/|...)`, which let `/admin` and `/api` without the slash reach React.)
  - Unknown `/api/...` paths still get Django's 404, so the API never returns HTML.
  - Page routes such as `/dashboard` and `/items/snippets` get `index.html`, and React Router takes over. React's own "Page not found" page handles unknown pages.
- **The view:** it reads `settings.BASE_DIR / "frontend_build" / "index.html"` once and returns it with `Cache-Control: no-cache`, so a new deploy is picked up straight away. The hashed assets under `/static/` can be cached for a long time.
- **Without a build:** if `frontend_build/index.html` doesn't exist (local dev, tests), the view returns 404 with a short message, and the tests cover both cases.
- **To test:** whether Vercel sends every non-static path to the Django function. The guide implies it does, since zero-config needs no rewrites in `vercel.json`.

### 5. Migrations: by hand, before each deploy that needs them

| Option | Verdict |
| --- | --- |
| By hand from my machine, over the direct connection | **Recommended.** It's explicit, it never runs from a preview, and it fits CLAUDE.md's rule that nothing runs against `production` unless I say so. |
| In the build step | No. Preview builds run the same script, and a failed build could leave the schema half-changed. Neon's pooler (transaction mode) also isn't meant for migrations. |
| GitHub Action | Later, perhaps. It needs a remote and a secret holding the production URL. |

Neon recommends the **direct** connection string (without `-pooler`) for migrations (Neon Django guide). The command for step 11 sets the URL for one command only, in PowerShell, never in `.env`:

```powershell
$env:DATABASE_URL = "<production direct URL>"; uv run python manage.py migrate; Remove-Item Env:DATABASE_URL
```

A rule for later deploys: migrations must work with the old code still running (add first, remove later). Then run `migrate` before the code deploy.

### 6. Preview deployments must never touch `production`

- **When previews happen:** on every push to a non-production branch, every pull request, and every `vercel` run without `--prod`. The first deploy of a new project always goes to production (Environments page).
- **Environment variables** are scoped to Production, Preview and Development separately (Environment variables page).
- **Recommended:** give previews no variables at all. A preview then has no `DJANGO_SECRET_KEY`, so Django refuses to start, and it can't reach any database.
  - Previews also sit behind Vercel Authentication by default (Standard Protection covers every domain except production; Vercel Authentication page).
- **With a Git remote:** turn branch previews off in `vercel.json`, with `"git": { "deploymentEnabled": false }`, then allow only `main`, with `{ "main": true }` (Git configuration page).
- **Later, if previews become useful:** the Neon integration can create a branch per preview (`preview/<git-branch>`). Free projects are limited to 10 branches, and we already use 2.

### 7. Neon from a serverless function

- **The app uses the pooled connection string** (host with `-pooler`), as Neon's Django guide says. The pooler is PgBouncer in transaction mode, with up to 10,000 client connections.
- **Settings from the Neon guide:**
  - `CONN_MAX_AGE = 300`
  - `CONN_HEALTH_CHECKS = True`
  - `DISABLE_SERVER_SIDE_CURSORS = True`, because transaction mode doesn't support server-side cursors

  Django already turns off psycopg's prepared statements, so nothing else is needed.
- **Migrations and `pg_dump`** use the direct string.
- **Cold starts:**
  - Neon scales to zero after 5 minutes of inactivity. That's fixed on Free, and it wakes "within a few hundred milliseconds".
  - A cold Vercel function adds Django's import time on top.
  - Expect roughly a second on the first request after a quiet period. **To test** in step 11.

### 8. Regions: Singapore for both

- **Neon has no Mumbai region.** Its AWS regions are N. Virginia, Ohio, Oregon, Frankfurt, London, Singapore (`aws-ap-southeast-1`), Sydney and São Paulo.
- **The region is fixed:** "You cannot change the region for an existing project" (Regions page).
- **Vercel has Mumbai (`bom1`) and Singapore (`sin1`).** Hobby runs functions in one region, `iad1` (Washington) by default.
- **The pick is `sin1` with Neon's Singapore region,** so each query stays inside one region. Users in India are about 50 ms further from Singapore than from Mumbai, but that cost comes once per request rather than once per query. The dashboard runs 8 queries per request.
  - **Setting it:** `"regions": ["sin1"]` in `vercel.json`, or Settings → Functions → Function Regions.
- **Confirmed 2026-12-28:** the Neon project is in Singapore (`aws-ap-southeast-1`), so `sin1` it is.

### 9. Production settings for `check --deploy`

Everything goes in one `if not DEBUG:` block in `settings.py`, so local development stays as it is.

| Setting | Value | Why |
| --- | --- | --- |
| `DEBUG` | `False` | "You must never enable debug in production." |
| `SECRET_KEY` | 50+ random characters, from `DJANGO_SECRET_KEY` | Django's check warns about short or simple keys |
| `ALLOWED_HOSTS` | the project's production domain, for example `devstash-xyz.vercel.app` | Django refuses requests without it. The exact domain is safer than `.vercel.app`. |
| `SECURE_PROXY_SSL_HEADER` | `("HTTP_X_FORWARDED_PROTO", "https")` | Vercel ends HTTPS at its edge. **Without this, Django thinks requests are HTTP and the CSRF origin check fails**, for the same reason as the Vite proxy bug in step 9. Safe only if Vercel sets the header itself and overwrites any value the client sends. **To test.** |
| `SECURE_SSL_REDIRECT` | `True` | Vercel already redirects HTTP to HTTPS. With the proxy header right, this does no harm. Without it, it causes an endless redirect loop. |
| `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE` | `True` | Cookies only over HTTPS |
| `SECURE_HSTS_SECONDS` | `3600` at first, then `31536000` once it works | Django warns that a wrong value "can irreversibly (for some time) break your site". Step 11 also sets `SECURE_HSTS_INCLUDE_SUBDOMAINS` (it covers only the project's own `*.devstash-five-pearl.vercel.app`) and silences `security.W021`: a `vercel.app` address can't be preloaded. |
| `CSRF_TRUSTED_ORIGINS` | not needed | It's for cross-origin requests. Pages and API share one origin. Only the two-project fallback needs it. |
| `LOGGING` | a console handler at `INFO` for `django` | With `DEBUG` off, Django's default logging prints no errors. Vercel keeps runtime logs for 1 hour on Hobby. The console email backend (step 13) writes to stdout either way. |

### 10. Environment variables

| Name | Production | Preview | Development | In `.env.example` |
| --- | --- | --- | --- | --- |
| `DJANGO_SECRET_KEY` | a new random key | none | (local `.env`) | already there, fake value |
| `DJANGO_DEBUG` | `False` | none | `True` | already there |
| `DJANGO_ALLOWED_HOSTS` | the production domain | none | `localhost,127.0.0.1` | already there |
| `DATABASE_URL` | Neon `production` branch, **pooled** | none | Neon `development` branch | already there (update the comment: pooled in production, direct locally) |

- **No Development-scope variables in Vercel.** We don't use `vercel env pull`, and `.env` stays the only local source.
- **After changing a variable, redeploy.** Existing deployments keep their old values (Environment variables page).

### 11. Getting the code to Vercel

| Way | What it needs | Fit |
| --- | --- | --- |
| **GitHub repo linked to the project** | A GitHub remote. Pushing `main` makes a production deploy, and other branches make previews (or none, see question 6). | **Recommended.** A portfolio wants the code on GitHub anyway, and deploys become `git push`. |
| Vercel CLI (`vercel link`, then `vercel --prod`) | `npm i -g vercel` and signing in. It uploads the local folder (up to 100 MB and 15,000 files), so a `.vercelignore` must leave out `node_modules`, `.venv` and `.env`. | Works without a remote. Builds can also run locally (`vercel build` then `vercel deploy --prebuilt`). |

- **To test:** whether a project first deployed from the CLI can be linked to GitHub later. The pages I read don't say.
- **Hobby can't connect repos owned by a GitHub organization,** so the repo must be under a personal account (Limits page).

### 12. Hobby limits

| Limit | Hobby | This app |
| --- | --- | --- |
| Function bundle (Python) | 500 MB uncompressed | Django, DRF and psycopg are far below this. **To test:** that `frontend/node_modules` doesn't end up in the bundle. `excludeFiles` in `vercel.json` can drop folders. |
| Request and response body | 4.5 MB | Fits the 3 MB upload cap with room for multipart overhead |
| Duration | 300 s | API calls take well under a second |
| Memory | 2 GB | Plenty |
| Invocations | 1,000,000 a month | Plenty |
| Active CPU | 4 hours a month | Fine for a portfolio, though a crawler could use it up |
| Data transfer | 100 GB fast data, 10 GB origin | Plenty |
| Deployments | 100 a day | Plenty |
| Build | 45 minutes | The React build takes seconds |
| Going over | Usually means waiting until the 30-day period resets | No bill |

- **Commercial use:** the overview says Hobby is for personal, non-commercial projects. The pages I read today (Hobby plan, Fair use) don't state that rule, but neither do they say commercial use is allowed. **To check** in the terms before real payments (stretch S3). Mock or test payments in a portfolio are fine.

### 13. Fallbacks

- **Two Vercel projects from the same repo:**
  - a Vite project with `vercel.json` rewrites such as `{ "source": "/api/:path*", "destination": "https://<django-project>.vercel.app/api/:path*" }` for `/api`, `/_allauth`, `/admin` and `/static`
  - The browser sees one domain. The docs don't say outright that external rewrites proxy the request, but their wording implies it. **To test** if needed.
  - **Django would then see its own host, not the frontend's,** so it needs `CSRF_TRUSTED_ORIGINS = ["https://<frontend domain>"]`.
  - Session cookies (no `Domain` attribute) are stored for the frontend domain, which is what we want.
  - **Cost:** 2 projects, 2 sets of environment variables, and the Vite project needs Root Directory `frontend/`.
- **Render free web service for Django, with Neon kept as the database:**
  - Sleeps after 15 minutes idle, and wakes in "about one minute"
  - 750 free hours a month
  - No shell, no persistent disk, SMTP ports blocked
  - Needs a WSGI server (`gunicorn`, a new package to approve) and its own static file setup (WhiteNoise, another new package).
  - Never use Render's free Postgres: it expires after 30 days.

---

## Recommended approach (step 11)

### Files to add or change

**`backend/pyproject.toml`:** the build hook.

```toml
[tool.vercel.scripts]
# Vercel runs this after installing Python dependencies (step 11 checks the order
# against collectstatic).
build = "bash build_frontend.sh"
```

**`backend/build_frontend.sh`:** new.

```bash
#!/usr/bin/env bash
# Build the React app into backend/frontend_build/ for collectstatic and the
# catch-all view. Runs on Vercel (from backend/) and locally.
set -euo pipefail
cd ../frontend
npm ci
npm run build
```

**`frontend/vite.config.ts`:** the output folder and base.

```ts
build: {
  outDir: '../backend/frontend_build',
  emptyOutDir: true,
},
base: command === 'build' ? '/static/' : '/', // function form: defineConfig(({ command }) => ({ ... }))
```

**`backend/config/settings.py`:**

```python
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
FRONTEND_BUILD_DIR = BASE_DIR / "frontend_build"  # written by build_frontend.sh
STATICFILES_DIRS = [FRONTEND_BUILD_DIR] if FRONTEND_BUILD_DIR.exists() else []

# Neon's pooler is PgBouncer in transaction mode (see docs/deploy-plan.md).
DATABASES["default"] |= {
    "CONN_MAX_AGE": 300,
    "CONN_HEALTH_CHECKS": True,
    "DISABLE_SERVER_SIDE_CURSORS": True,
}

if not DEBUG:
    # Vercel ends HTTPS at its edge and sets X-Forwarded-Proto.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 3600  # raise to 31536000 once production works
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True

SILENCED_SYSTEM_CHECKS = ["security.W021"]  # no preload on vercel.app

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"django": {"handlers": ["console"], "level": "INFO"}},
}
```

**`backend/config/views.py` and `config/urls.py`:** the catch-all view, added last.

```python
re_path(r"^(?!(?:api|_allauth|admin|static)(?:/|$)).*$", FrontendView.as_view(), name="frontend")
```

`FrontendView` returns `FRONTEND_BUILD_DIR / "index.html"` with `Cache-Control: no-cache`, or a 404 when the file doesn't exist. It needs tests for:
- a page route gets `index.html`
- an `/api/` path still gets a 404
- a missing build gets a 404

**`backend/vercel.json`:** new.

```json
{
  "regions": ["sin1"],
  "git": { "deploymentEnabled": { "*": false, "main": true } }
}
```

**`.gitignore`:** add `backend/frontend_build/`.

**`.env.example`:** comment that production uses the pooled URL and local development the direct one.

### Commands for step 11, in order

1. Run all the checks from `coding-standards.md`.
2. Run `bash build_frontend.sh`, then `uv run python manage.py collectstatic --noinput`, locally to confirm the build works. Then check that `uv run python manage.py check --deploy` reports nothing with `DJANGO_DEBUG=False` and a long test key set for that one command only.
3. **On GitHub (you):** create a personal repo, add it as the `origin` remote, and push `main`.
4. **On Vercel (you, with me guiding):**
   - Create a new project from the repo, with Root Directory `backend/`.
   - Add the 4 Production variables.
   - Check the Function Region is `sin1`.
5. **Migrations (you run it, or I run it after you say so in that session):** the `migrate` command from question 5, against the `production` direct URL. Don't run `seed_demo` there: production starts empty, apart from the 7 system types the migration creates.
6. Deploy: push `main`, or press Deploy in the dashboard.
7. Smoke test:
   - `https://<domain>/api/health/` returns `{"status": "ok", "database": "ok"}`
   - `/dashboard` loads React, and the API answers 403 when signed out
   - `/admin/` shows its login page with styles
   - `/api/docs/` loads
   - `/items/snippets`, after a refresh, still gets `index.html`
8. Create a production superuser from your machine (the direct URL again) and sign in to `/admin/`. This tests CSRF over HTTPS.

### To test first in step 11

1. **`npm` is available in the Python build image,** and `build_frontend.sh` runs. If it doesn't, use the two-project fallback.
2. **The build script runs before Vercel's `collectstatic`,** so `/static/assets/...` exists. If it doesn't, add `collectstatic` to the build script.
3. **`backend/frontend_build/index.html` is in the function bundle,** so the catch-all view can read it.
4. **Every non-static path reaches Django** (`/dashboard` and `/items/snippets` after a refresh).
5. **Vercel sets `X-Forwarded-Proto: https`** and overwrites any value the client sends. Sign in to the admin to prove CSRF passes.
6. **Vercel installs from `uv.lock`** (exact versions) and leaves out the `dev` group. Check the build log.
7. **The bundle stays small** and doesn't include `frontend/node_modules`. The build log shows the function size.
8. **The cold start time** after 5 or more idle minutes.
9. **Whether a CLI-created project can link to GitHub later.** This only matters if we deploy from the CLI first.
10. **The commercial-use wording** in Vercel's current terms, before stretch S3.

### Results from step 11 (2026-12-28)

Live at `https://devstash-five-pearl.vercel.app` (the name `devstash.vercel.app` was taken). Build log: about 22 s, Vercel CLI 69.8.0, uv 0.13.9, Python 3.12.

| # | Result |
| --- | --- |
| 1 | **Yes.** `npm ci` and `npm run build` run in the Python build (npm prints a harmless `Unknown env config "cache-dir"` warning). No fallback needed. |
| 2 | **Yes.** Order: install from `uv.lock`, then `bash build_frontend.sh`, then Vercel loads Django's settings and runs `collectstatic`. Settings load after the build, so `STATICFILES_DIRS` sees `frontend_build/`. |
| 3 | **Yes.** `/items/snippets` returns `index.html`, so `FrontendView` can read it inside the function. |
| 4 | **Yes.** `/dashboard` and `/items/snippets` reach Django; `/api/unknown/` stays a Django 404. No rewrites needed. |
| 5 | **Yes.** Admin sign-in works over HTTPS, and a test POST with a wrong password got the normal form error, not a CSRF 403. `http://` gets a 308 to `https://` from Vercel before Django. |
| 6 | **Partly.** The log says "Installing required dependencies from uv.lock". It doesn't show whether the `dev` group is left out. |
| 7 | **Not shown.** The build log doesn't print the function size. The function works and deploys in about 12 s; check the size in the deployment's Functions tab if it ever matters. |
| 8 | **Not measured yet.** Warm requests take about 0.14–0.25 s. A cold start showed "Loading your dashboard…" for about a second. |
| 9 | **Not needed:** the project was imported from GitHub. |
| 10 | **Not checked:** only matters before stretch S3. |

**Also learned:**

- **The function region is `sin1`** (`x-vercel-id: bom1::sin1::…`: Mumbai edge, Singapore function). The build itself runs in `iad1`, which doesn't matter.
- **The first deploy fails by design:** with no variables, Vercel can't load Django's settings (`DJANGO_SETTINGS_FAILED`). Add the 4 Production variables, then redeploy.
- **`DJANGO_ALLOWED_HOSTS` must be the domain under Settings → Domains.** A wrong one gives `Bad Request (400)` and `DisallowedHost` in the runtime log. Per-deployment URLs (`devstash-<id>-kaushals-projects.vercel.app`) also give 400, and are behind Vercel Authentication anyway.
- **Security headers on every response:** HSTS 3600 with `includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Cross-Origin-Opener-Policy` `same-origin`.
- **The runtime log prints `/var/.env not found`** on each cold start. It's django-environ looking for a `.env` that production doesn't need; harmless.

---

## Limits, costs and risks

- **Cost: ₹0.** Vercel Hobby and Neon Free need no card. Things that would change that:
  - a custom domain (optional, step 41)
  - Vercel Pro, if traffic or a commercial use needs it
  - Neon Launch, if the 1 GB of storage or the 100 CU-hours run out, though by then the free plan just suspends compute for the rest of the month
- **Neon Free:**
  - 1 GB storage per project; writes are blocked beyond that
  - 100 CU-hours a month, about 400 hours at the smallest size
  - 5 GB egress a month
  - 10 branches
  - 6 hours of history, so production has almost no point-in-time recovery. Take a manual snapshot (1 allowed) before risky migrations.
- **Risks:**
  - The build ordering and bundle questions, To test 1 to 4. The fallback exists.
  - A wrong HSTS value. Start at 1 hour.
  - Migrations run by hand can be forgotten. Keep the deploy steps as a checklist (step 40's README).
  - Vercel Hobby keeps runtime logs for 1 hour, so production errors must be checked quickly.

## Still unknown

Everything marked **To test** above. The Neon region is confirmed: Singapore.

## Sources (checked 2026-12-28)

Official:
- [Vercel: Django guide](https://vercel.com/docs/frameworks/full-stack/django)
- [Vercel: zero-configuration Django support (changelog)](https://vercel.com/changelog/zero-configuration-django-support)
- [Vercel: Python runtime](https://vercel.com/docs/functions/runtimes/python)
- [Vercel: Python version](https://vercel.com/docs/functions/runtimes/python/python-version)
- [Vercel: configure a build (Root Directory)](https://vercel.com/docs/builds/configure-a-build)
- [Vercel: build image](https://vercel.com/docs/builds/build-image)
- [Vercel: vercel.json](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel: Git configuration](https://vercel.com/docs/project-configuration/git-configuration)
- [Vercel: function regions](https://vercel.com/docs/functions/configuring-functions/region)
- [Vercel: regions list](https://vercel.com/docs/regions)
- [Vercel: function limitations](https://vercel.com/docs/functions/limitations)
- [Vercel: limits](https://vercel.com/docs/limits)
- [Vercel: Hobby plan](https://vercel.com/docs/plans/hobby)
- [Vercel: fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Vercel: environment variables](https://vercel.com/docs/environment-variables)
- [Vercel: environments](https://vercel.com/docs/deployments/environments)
- [Vercel: deployment protection](https://vercel.com/docs/deployment-protection)
- [Vercel: Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)
- [Vercel: CLI deploy](https://vercel.com/docs/cli/deploy) and [CLI link](https://vercel.com/docs/cli/link)
- [Vercel: Git](https://vercel.com/docs/git)
- [Neon: Django guide](https://neon.com/docs/guides/django)
- [Neon: connection pooling](https://neon.com/docs/connect/connection-pooling)
- [Neon: regions](https://neon.com/docs/introduction/regions)
- [Neon: scale to zero](https://neon.com/docs/introduction/scale-to-zero)
- [Neon: Vercel overview](https://neon.com/docs/guides/vercel-overview), [Neon-managed integration](https://neon.com/docs/guides/neon-managed-vercel-integration), [Vercel-managed integration](https://neon.com/docs/guides/vercel-managed-integration)
- [Neon: pricing](https://neon.com/pricing)
- [Django 5.2: deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/)
- [Django 5.2: settings](https://docs.djangoproject.com/en/5.2/ref/settings/) (CSRF and connection settings read in full; the `SECURE_*` and `STORAGES` entries from a summary of the page)
- [Django 5.2: deploying static files](https://docs.djangoproject.com/en/5.2/howto/static-files/deployment/) and [staticfiles reference](https://docs.djangoproject.com/en/5.2/ref/contrib/staticfiles/)
- [Vite: shared options (`base`)](https://vite.dev/config/shared-options) and [building for production](https://vite.dev/guide/build)
- [Render: free instances](https://render.com/docs/free)

Context7 wasn't connected, so library docs were read directly from the sites above.
