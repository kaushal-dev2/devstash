# History

Finished features, oldest first. One line each: date, roadmap number, what shipped. Not auto-loaded; read it only when asked.

- 2026-12-28: #1 Repo and tooling: git on main, CLAUDE.md loading three context files, gated /feature and /research skills, .env blocked from Claude.
- 2026-12-28: #2 Django skeleton: Django 5.2 + DRF on uv, settings from .env, Neon development branch, custom email User with admin, /api/health/ and Swagger, 17 pytest tests.
- 2026-12-28: #3 React skeleton: Vite 8 + React 19 + TypeScript 6 (strict), Tailwind v4 and shadcn/ui (Radix, dark), React Router data mode, TanStack Query, API client with CSRF and typed ApiError, home page API status through the Vite proxy, 28 Vitest tests.
- 2026-12-28: #4 Plan approved: project-overview.md, roadmap.md and coding-standards.md approved; phase 1 gate passed.
- 2026-12-28: #5 Dashboard layout: ported DevStash top bar, collapsible sidebar (7 types, favorite and recent collections), user menu and mobile Sheet drawer on snake_case mock data; DashboardLayout as a layout route with NotBuiltPage for unbuilt paths; responsive at 1024px and 768px; 41 Vitest tests.
- 2026-12-28: #6 Dashboard content: ported DevStash stats cards, collection cards, item cards (with copy button), Pinned and Recent Items on mock data shaped like /api/dashboard/; relative dates in en-IN; responsive grids at 768px and 1024px; 64 Vitest tests. Phase 2 (UI shell) complete.
- 2026-12-28: #7 Core models: new `stash` app with ItemType, Tag, Collection, Item and ItemCollection (UUID ids for items and collections, conditional unique rule for system types, per-user tags, delete rules, hex-colour and http/https URL validation, 5 composite indexes); 7 system types from a reversible data migration; admin for all 5 models with link inlines; 56 pytest tests. Phase 3 started.
- 2026-12-28: #8 Demo seed command: `seed_demo` recreates demo@example.com with DevStash's 18 items (checked field by field against its seed), 5 collections and 17 tags; rerun-safe in one transaction, demo user's data only; validated bulk saves (about 22 queries); no password in code (`--password`, checked by Django's rules); refuses with DEBUG off unless `--allow-production`; 86 pytest tests.
