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
- [ ] 3. The deploy, together

## Notes

- Depends on 10 (done) and the private GitHub repo (done). Closes Phase 3.
- Decisions (approved 2026-12-28): HTTPS settings on `not DEBUG`; Vite `base` for builds only; you run `migrate` and `createsuperuser` against `production`; a production superuser; `DJANGO_ALLOWED_HOSTS` set to the exact Vercel domain after import.

## Last step

Slice 1 committed (1cc6e5a). Slice 2 built: build script, Vercel hook, Vite outDir and base, vercel.json, .gitignore, .gitattributes; built and served locally from port 8000. Waiting for commit.
