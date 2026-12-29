# Current Feature: E2E Tests (Playwright)

## Status

In Progress

## Spec

`context/features/playwright-e2e-spec.md`

## Goals

- `@playwright/test` with Chromium; `npm run e2e`; Vitest skips `e2e/`
- Own servers: Django 8010 (verification off), Vite 5183 (`DJANGO_URL`), Neon development branch
- `delete_e2e_users` cleans up `e2e-<hex>@example.com` users after each run
- Flows: sign-up with sign-out and sign-in; snippet create, edit, delete

## Slices

- [x] 1. Setup: Playwright, config, Vite and Vitest changes, cleanup command with pytest, smoke test
- [ ] 2. Flows: auth and item specs, helper, docs; full run and failing-test check

## Notes

- Depends on 21 (done). Track: fast. New dev package `@playwright/test` and the Chromium download approved with the spec.

## Last step

Spec approved; building on the fast track.
