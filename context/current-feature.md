# Current Feature: First production deploy on Vercel

## Status

In Progress

## Spec

`context/features/first-deploy-spec.md`

## Goals

- Production settings: static files, Neon pooler options, HTTPS block on `not DEBUG`, `LOGGING`; `check --deploy --fail-level WARNING` clean
- `FrontendView` catch-all returns React's `index.html` for page routes, never for `/api/`, `/_allauth/`, `/admin/` or `/static/`
- Build: `build_frontend.sh` from the `[tool.vercel.scripts]` hook, Vite output in `backend/frontend_build/` with `base` `/static/` for builds only, `vercel.json` (`sin1`, deploy `main` only)
- Live on Vercel from `kaushal-dev2/devstash`, Root Directory `backend/`, 4 Production variables, Neon `production` migrated
- Every "To test first" item in `docs/deploy-plan.md` answered; overview updated with the live URL

## Slices

- [x] 1. Production settings and the catch-all view
- [x] 2. The build
- [x] 3. The deploy, together

## Notes

- Depends on 10 (done) and the private GitHub repo (done). Closes Phase 3.
- Decisions (approved 2026-12-28): HTTPS settings on `not DEBUG`; Vite `base` for builds only; you run `migrate` and `createsuperuser` against `production`; a production superuser; `DJANGO_ALLOWED_HOSTS` set to the exact Vercel domain after import.
- First build (no variables yet, failed as expected at Django settings): npm works in the Python build; order is uv.lock install, then `build_frontend.sh`, then Vercel reads settings; Python 3.12; build machine in iad1 (function region still to check).
- Second build succeeded (22 s): Vercel detects Django 5.2.20 and runs collectstatic after `build_frontend.sh`. Production domain is `devstash-five-pearl.vercel.app` (function in sin1, edge bom1); its 400s were `DisallowedHost` because `DJANGO_ALLOWED_HOSTS` had `devstash-nine-tau.vercel.app`, which isn't this project (404, no function). Per-deployment URLs are behind Vercel Authentication (302 to SSO). Runtime log shows "/var/.env not found" from django-environ on every cold start (harmless; tidy later).
- Live smoke test (DJANGO_ALLOWED_HOSTS=devstash-five-pearl.vercel.app): health 200; dashboard/item-types 403 signed out and the page shows "You're signed out."; `/items/snippets` 200 (React); `/api/unknown/` 404; `/admin/` 302 to login with `/static/admin/css/base.css` 200; schema lists the 4 paths; http to https 308 (Vercel); HSTS 3600 + includeSubDomains, nosniff, DENY, same-origin; warm responses about 0.14 s. Per-deployment URLs give 400 (not in ALLOWED_HOSTS) behind Vercel Authentication: expected.

## Last step

Slice 3 committed: live at https://devstash-five-pearl.vercel.app, smoke-tested, production superuser signs in, Neon production password reset and DATABASE_URL updated (health reports database ok after redeploy). To test results in docs/deploy-plan.md; overview and settings comment updated. Waiting for the review.
