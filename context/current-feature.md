# Current Feature: Auth phase 3

## Status

In Progress

## Spec

`context/features/auth-phase-3-spec.md`

## Goals

- GitHub sign-in through allauth headless: a "GitHub" button on `/sign-in` and `/register`, shown only when allauth lists GitHub
- Keys from `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` (no `SocialApp` row); GitHub is off when they're unset
- `allauth.urls` under `/accounts/` for the callback; `accounts` kept out of the React catch-all and added to the Vite proxy
- A GitHub-verified email that matches an existing account signs in to it and links GitHub (`EMAIL_AUTHENTICATION` + `AUTO_CONNECT`)
- `/auth/callback`: go on to `next` or `/dashboard`; explain an error or a missing verified email
- The notice gains "Use Sign in with GitHub." when the button shows (closes `TODO(14)`)
- pytest with GitHub's HTTP mocked (redirect, new user, existing-email link, error); Vitest for the button, the config hook and the callback page
- Works through Vite locally and on the live site

## Slices

- [x] 1. Backend: apps and migration, keys, URLs, catch-all and proxy, settings, pytest; confirm the `config` shape
- [x] 2. React: config hook, GitHub button, `/auth/callback`, notice sentence, tests
- [ ] 3. The real check through Vite (your local OAuth app and `.env` keys)

## Notes

- Depends on 12 (done).
- You create two GitHub OAuth apps (local `http://localhost:5173`, production on the Vercel URL); callback path `/accounts/github/login/callback/`. Keys go in `.env` and Vercel only; I never read them.
- Production needs `migrate` at the push (allauth's social account tables). You run it.
- GitHub sign-in works through Vite, not at `127.0.0.1:8000`, because the callback follows the request host.
- Slice 1 found: the GitHub provider needs `requests` and `oauthlib`, added through allauth's `socialaccount` extra (approved).
- Slice 1 found: an unsafe `callback_url` is redirected to our own `/auth/callback?error=unknown`, not refused with 400.
- Slice 1 found: an existing account whose email isn't verified yet gets GitHub linked, but must still confirm its email while verification is required (back at `/auth/callback` with a pending `verify_email`). Slice 2's callback page shows "Check your email" for it.
- `GET config`: `data.socialaccount.providers` = `[{id: "github", name, flows: ["provider_redirect"], client_id}]`, or `[]` without keys.

## Last step

Slices 1 (5d98924) and 2 committed. Slice 3 plan presented, waiting for approval.
