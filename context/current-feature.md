# Current Feature: React skeleton

## Status

In Progress

## Spec

`context/features/react-skeleton-spec.md`

## Goals

- Vite + React 19 + TypeScript (strict) in `frontend/`, using npm
- Tailwind v4 (theme in `src/index.css`, no config file), shadcn/ui with `Button`, `@/` alias, dark by default
- React Router data mode: `/`, `/dashboard` placeholder, "Page not found"
- TanStack Query with one `queryKeys` object
- `src/api/client.ts` as the only `fetch` caller: cookies, `X-CSRFToken` on unsafe methods, typed `ApiError`
- Home page shows the API status from `/api/health/` through the Vite proxy
- Vitest + React Testing Library tests; lint and build pass

## Slices

- [x] 1. Vite, Tailwind and shadcn
- [ ] 2. Router, data and API client
- [ ] 3. Tests

## Notes

- Keep whatever TypeScript version the Vite template installs; don't upgrade it by hand.
- CSRF cookie setting comes with allauth in step 12; this step tests the client with a simulated cookie.
- The template installed TypeScript 6.0.3 (kept). `strict` is set explicitly in `tsconfig.app.json`.
- create-vite now defaults to Oxlint; `--eslint` kept ESLint, as the standards say.
- shadcn 4 setup: Radix base (so DevStash's `components/ui/` ports cleanly), "Vega" preset (the classic shadcn look), neutral colours, lucide icons. It also added the Inter font, `tw-animate-css`, and `cn`: shadcn's own package that replaces `clsx` + `tailwind-merge`. All checked: published by shadcn, no install scripts, `npm audit` clean.
- ESLint's fast-refresh rule is off for `src/components/ui/` only, because shadcn files export variants next to components.

## Last step

Slice 1 committed. Slice 2 plan presented. Waiting for approval.
