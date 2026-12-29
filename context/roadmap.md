# Roadmap

I own this order. Re-order it any time a feature teaches me something.

- **Status:** done · in progress · next · backlog · merged (its work moved into the step named in the row) · moved (to Stretch)
- **Size:** S = 1 slice · M = 2–3 slices · L = split into phases before starting
- **Rule:** a feature starts only when everything in "Depends on" is done, and only after its phase gate passed.
- **Spec:** file name in `context/features/` (written just before the feature starts)
- **Track** (from 2026-12-29): steps 30, 31, 35 and 37 (file storage and payments) run on the **gated** track, one approved slice at a time. Every other step runs on the **fast** track: one approval for the spec and its slice plans, then build, review and complete with stops only for problems, merge and push. See `.claude/skills/feature/SKILL.md`.

## MVP

### Phase 0 · Foundation (gate: setup committed, both apps run locally)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 1 | Repo and tooling: install Python 3.12 and a current Node LTS, git, `.gitignore`, `.env.example`, `CLAUDE.md` (auto-loads only `coding-standards.md`, `roadmap.md` and `current-feature.md`; each feature spec names the `project-overview.md` sections to read), context files, skills, Neon project with `development` and `production` branches | done | — | S | foundation-repo-spec |
| 2 | Django skeleton: Python 3.12 venv, settings from env, `DATABASE_URL` → Neon dev branch, custom email User + manager, admin, DRF, pytest-django (`--reuse-db`), Ruff, `/api/health/` | done | 1 | M | django-skeleton-spec |
| 3 | React skeleton: Vite + TS, Tailwind v4 + shadcn/ui, React Router, TanStack Query, API client with CSRF, Vite proxy | done | 1 | M | react-skeleton-spec |

### Phase 1 · Plan (gate: I approve spec and roadmap)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 4 | Review and approve `project-overview.md` and this roadmap; adapt `coding-standards.md` for Django + React | done | — | S | — |

### Phase 2 · UI shell on mock data (gate: layout matches screenshots)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 5 | Dashboard layout: top bar, collapsible sidebar, mobile drawer (ported) | done | 3 | M | dashboard-layout-spec |
| 6 | Dashboard content on mock data: stats, collections, pinned and recent items | done | 5 | M | dashboard-content-spec |

### Phase 3 · Data and first deploy (gate: live on Vercel, migrations clean)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 7 | Core models: ItemType (+ system-type data migration), Item, Tag, Collection, ItemCollection, indexes, admin | done | 2 | M | core-models-spec |
| 8 | Demo seed command: `seed_demo` (demo user, 5 collections, 18 items) | done | 7 | S | seed-demo-spec |
| 9 | Dashboard API with real data: `/api/dashboard/`, `/api/item-types/`, replace mock data | done | 6, 7 | M | dashboard-api-spec |
| 10 | Research: deploying on Vercel as one project. Build React inside the Django build, `collectstatic`, catch-all view, migrations, regions, env vars; fallbacks: two projects, Render → `docs/deploy-plan.md` | done | 9 | S | research/vercel-deploy-research |
| 11 | First production deploy on Vercel: one project serving React and Django, Neon `production` branch, migrations applied, `check --deploy` clean | done | 10 | M | first-deploy-spec |

### Phase 4 · Auth (gate: GitHub sign-in works live; the auth audit runs in step 39)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 12 | Auth phase 1: allauth headless, register, sign in/out, session hook, `RequireAuth`, API locked to signed-in users, case-insensitive unique email (lowercase on save + `Lower("email")` constraint, found in the step 2 review); remove the DEBUG-only `/api/dev-auth/` sign-in page (added in step 9) | done | 11 | M | auth-phase-1-spec |
| 13 | Auth phase 2: email verification and password reset with the console email backend; verification required in dev, optional in production; "emails aren't delivered" notice | done | 12 | M | auth-phase-2-spec |
| 14 | Auth phase 3: sign in with GitHub | done | 12 | S | auth-phase-3-spec |
| 15 | ~~Profile~~: `/api/me/` moved into 34; change password, delete account and the "verify your email" banner moved to S8 (2026-12-28) | merged | — | — | — |
| 16 | ~~Rate limits~~: moved into 39; allauth's default limits already apply (2026-12-28) | merged | — | — | — |
| 17 | ~~Auth audit~~: moved into 39 (2026-12-28) | merged | — | — | — |

### Phase 5 · Core features (gate: unit tests and E2E tests green)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 18 | Items list by type: `/api/items/?type=`, `/items/:type`, pinned first, pagination, ownership tests | done | 12 | M | item-list-spec |
| 19 | Item drawer: detail endpoint, drawer UI with type badges, actions and copy button | done | 18 | M | item-drawer-spec |
| 20 | Item create: POST endpoint, New Item dialog with type-based fields, tags created on the fly; check the item type and tags belong to the user, and decide whether tag names are lowercased (found in the step 7 review) | done | 19 | M | item-create-spec |
| 21 | Item edit and delete: PATCH and DELETE, edit mode in drawer, confirm dialog | done | 20 | M | item-edit-delete-spec |
| 22 | Editors: Monaco with language selector, markdown Write/Preview (ported) | done | 21 | M | editors-spec |
| 23 | Collections: CRUD endpoints, `/collections` and `/collections/:id` with pagination, dialogs; collection picker in item create and edit, only the user's own collections (from step 24) | done | 18, 21 | M | collections-spec |
| 24 | ~~Assign items to collections~~: moved into 23 (2026-12-29) | merged | — | — | — |
| 25 | Favorites and pins: toggle endpoints, `/favorites` page with sorting | done | 21, 23 | M | favorites-pins-spec |
| 26 | Global search: `/api/search/`, Ctrl+K command palette | done | 23 | M | global-search-spec |
| 27 | ~~Editor preferences~~: moved to S9 (2026-12-29) | moved | — | — | — |
| 28 | E2E tests: register → create item → edit → delete, in Playwright | done | 21 | M | playwright-e2e-spec |
| 42 | CI (added 2026-12-29): GitHub Actions on every push and pull request; backend `ruff check`, `ruff format --check`, `makemigrations --check` and pytest against a Postgres service container (fake secrets in the workflow, no Neon access), frontend lint, Vitest and build; status badge; Playwright in CI decided in the spec | backlog | 28 | M | ci-spec |

### Phase 6 · Files, data and skeletons (gate: works in production)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 29 | ~~Research: file storage~~: becomes the first slice of 30 (2026-12-29) | merged | — | — | — |
| 30 | Uploads phase 1: research slice first (type detection, safe download headers, expiry cleanup on upload, management command or Vercel Cron on Hobby → `docs/file-storage-plan.md`, from step 29), then `StoredFile` model, multipart upload (3 MB, allow-list), owner-only download with safe headers, 1-hour expiry and purge, 200 MB total cap, upload throttle | next | 21 | M | uploads-phase-1-spec |
| 31 | Uploads phase 2: image gallery view, file list view, preview in drawer, "Experimental" notice and "Deletes in X min" badges | backlog | 30 | M | uploads-phase-2-spec |
| 32 | ~~Export and import~~: moved to S10 (2026-12-29) | moved | — | — | — |
| 33 | ~~AI skeleton~~: moved to S11 (2026-12-29) | moved | — | — | — |
| 34 | Plans and limits: `/api/me/` (usage, plan, feature flags; from step 15), `pro_until`, free-tier limits (50 items, 3 collections), Pro-only files, images and AI, INR plans endpoint, `/upgrade` page with ₹1,000/year | backlog | 13, 31 | M | plans-limits-spec |
| 35 | Payments phase 1: `billing` app, `Payment` model, provider interface, mock provider with simulated checkout, orders + verify endpoints | backlog | 34 | M | payments-phase-1-spec |
| 36 | ~~Research: Razorpay test mode~~: becomes the first slice of 37 (2026-12-29) | merged | — | — | — |
| 37 | Payments phase 2: research slice first (test keys, Orders API, Checkout, signature verification, webhooks, test cards and UPI → `docs/razorpay-plan.md`, from step 36), then Razorpay test-mode provider, Checkout in the browser, server signature check, webhook, refuse `rzp_live_` keys | backlog | 35 | M | payments-phase-2-spec |

### Phase 7 · Launch (gate: production verified)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| 38 | Homepage: port the DevStash homepage sections, INR pricing | backlog | 11, 34 | M | homepage-spec |
| 43 | Demo button (added 2026-12-29): "Try the demo" on the homepage and sign-in page signs into the shared demo account from `seed_demo` with one click; the demo account can't change its email or password, delete itself or pay; its data resets on a schedule or a reset command (decided in the spec); rate-limited | backlog | 8, 34, 38 | M | demo-button-spec |
| 39 | Security and code audit: `/security-review`, `code-scanner`, ownership test sweep, payment safety rules, `check --deploy`; auth audit from step 17 (cookie and CSRF settings on Vercel, session security, `auth-auditor` review); rate limits from step 16 (check allauth's limits, which use the per-instance cache on Vercel, and add DRF throttle settings) | backlog | 14, 28, 31, 37, 43 | M | — |
| 40 | README and API docs: architecture diagram, local setup, Swagger at `/api/docs/`, CI badge and demo link (steps 42, 43), credits | backlog | 39 | S | readme-spec |
| 41 | Production launch: custom domain (optional), final live test of every flow (payments stay mock or test, emails stay in the logs) | backlog | 38, 40, 42, 43 | S | launch-spec |

## Stretch (after launch, in this order)

| # | Feature | Status | Depends on | Size | Spec |
|---|---------|--------|------------|------|------|
| S1 | Research: AI provider choice and cost limits → `docs/ai-plan.md` | backlog | 41 | S | research/ai-research |
| S2 | Connect a real AI provider to the skeleton, starting with Suggest tags | backlog | S1, S11 | M | ai-provider-spec |
| S3 | Razorpay live mode: KYC, business decision, hosting plan that allows commercial use | backlog | 41 | L | — |
| S4 | Auto-renewing subscriptions | backlog | S3 | M | subscriptions-spec |
| S5 | Custom item types | backlog | 41 | M | custom-types-spec |
| S6 | Permanent file storage: object storage (for example Cloudflare R2) behind the `FileStorage` interface, presigned URLs, no 1-hour expiry | backlog | 41 | M | permanent-storage-spec |
| S7 | Real email delivery: free SMTP provider (Brevo, or Resend with a domain), verification required in production | backlog | 41 | S | email-delivery-spec |
| S8 | Account settings: change password, delete account, "verify your email" banner in optional mode (from step 15) | backlog | 41 | M | account-settings-spec |
| S9 | Editor preferences: JSON field, settings page, Monaco applies them (was step 27) | backlog | 41 | S | editor-settings-spec |
| S10 | Export and import: JSON export, import preview, import in one transaction with duplicate detection (was step 32) | backlog | 41 | M | import-export-spec |
| S11 | AI skeleton: `ai` app, `AIProvider` interface, 4 endpoints returning "coming soon", `features.ai` flag in `/api/me/` (from 34), 4 buttons with "Coming soon" badge (was step 33); S2 builds on it | backlog | 41 | M | ai-skeleton-spec |

## Ideas (unordered, not committed)

- Duplicate item
- Item sorting on list pages
- Trash with 30-day restore
- Tags page
- Public read-only share link for one item
- Light theme toggle
- Keyboard shortcuts
- ZIP export including files
- Dockerfile and docker-compose for local development (a learning goal, not required)
