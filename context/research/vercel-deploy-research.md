# Research: deploying on Vercel as one project

Roadmap step 10. Step 11 (the first production deploy) follows this plan.

## Output

`docs/deploy-plan.md`

## Context

- The repo has `backend/` (Django 5.2, uv, `backend/manage.py`, `backend/pyproject.toml`, `backend/uv.lock`) and `frontend/` (Vite + React, `npm run build` → `frontend/dist/`). There's no Git remote yet.
- The plan is one Vercel project on the Hobby plan, so the browser sees one origin (see `project-overview.md` → Architecture and Hosting and Deployment). React is built during the Django build, Django collects it as static files, and a catch-all Django view returns `index.html` for page routes.
- Settings come from environment variables through django-environ (`.env.example`). The database is Neon: `development` branch for local work, `production` branch for the live site.
- In development, Vite proxies `/api`, `/_allauth`, `/admin` and `/static` to Django, keeping the browser's host (`changeOrigin: false`) so session cookies and CSRF work as one origin.

## Questions

1. **Zero-config Django:** how does Vercel find and run a Django project today?
   - Can it use `backend/` as the Root Directory?
   - Does it install from `pyproject.toml` with `uv.lock`, or does it need `requirements.txt`?
   - Which Python version does it use, and how is the version pinned?
2. **Building React inside the Django build:** can the build script in `pyproject.toml` (`[tool.vercel.scripts]`, or whatever Vercel documents now) run `npm ci && npm run build` in `frontend/`?
   - Is Node available in the Python build image?
   - With the Root Directory set to `backend/`, can the build reach `../frontend`? Look at "Include source files outside of the Root Directory".
3. **Static files:** when Vercel runs `collectstatic` and serves `STATIC_ROOT` from its CDN:
   - Which settings are needed (`STATIC_ROOT`, `STATICFILES_DIRS`, the hashed-filename storage)?
   - Is WhiteNoise needed or not?
   - How do the React build's assets get the right URLs (Vite `base`)?
4. **The catch-all view:** how should Django return React's `index.html` for page routes without catching `/api/`, `/_allauth/`, `/admin/` or `/static/`, and with the right cache headers?
5. **Migrations:** what are the options for running `migrate` against the Neon `production` branch?
   - by hand from a local machine
   - in the build step
   - a GitHub Action
   - What are the risks of each, given that preview builds may run too?
   - Recommend one.
6. **Preview deployments:** which database do Vercel preview deployments use?
   - How do we make sure previews never touch the `production` branch: a Neon preview branch, separate env vars per environment, or previews turned off?
7. **Neon from a serverless function:**
   - Should the app use the pooled connection string or the direct one?
   - What should `CONN_MAX_AGE` be, and what about the connection health checks?
   - What do the cold starts of Neon (scale to zero) and Vercel add up to?
8. **Regions:**
   - Which Neon region is the project in, or which one is closest to India?
   - Which Vercel function regions does Hobby allow?
   - Which pair do we pick, and how is it set?
9. **Production settings:** list everything `manage.py check --deploy` will ask for, with values for Vercel:
   - `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` and `SECURE_PROXY_SSL_HEADER`
   - secure cookies, HSTS and SSL redirect
   - `SECRET_KEY` and `DEBUG`
   - logging to stdout, so the console email backend shows in Vercel's logs
10. **Environment variables:** the full list for production, the scope each needs (Production, Preview or Development), and what goes in `.env.example`.
11. **Getting code to Vercel:** what are the options without a Git remote (the Vercel CLI) and with one (a GitHub repo linked to the project)? Which fits this project, and what does each need from me?
12. **Limits:** which Hobby limits could this app hit?
    - the 500 MB function bundle with the React build and static files included
    - the 4.5 MB request and response body limit
    - duration, invocations and CPU hours
    - non-commercial use
13. **Fallbacks:** what changes if building React inside the Django build doesn't work?
    - **Two Vercel projects:** a Vite project whose `vercel.json` rewrites `/api`, `/_allauth`, `/admin` and `/static` to the Django project. Do cookies and CSRF still work as one origin?
    - **Django on Render's free web service with Neon:** sleep behaviour, build command and settings changes.

## Include

- **Exact file contents** to add or change, for example:
  - `pyproject.toml` sections
  - a `vercel.json`, if one is needed
  - the settings changes
  - the catch-all view and its URL
  - the Vite `base`
- **Commands for step 11,** in order: from linking the project to the first deploy, `migrate`, `check --deploy` and a smoke test of `/api/health/`, the dashboard and the admin.
- **A checklist of things to test first in step 11,** marked **To test**, starting with whether the React build works inside the Django build.
- **Costs:** expected to be ₹0, with what would change that.

## Sources

- Official docs first:
  - Vercel: the Django framework guide, the Python runtime, build configuration, Root Directory settings, function regions, limits, the Hobby plan, environment variables and preview deployments
  - Neon: connection pooling, Django guide, regions, branching
  - Django: the deployment checklist, static files, `check --deploy`
  - Vite: `base` and the build options
- Context7 for library docs, when it's connected.
- Web search for plan limits and recent changes. Label community sources as community sources.
- The sources already listed in `project-overview.md` → Sources, re-checked.
