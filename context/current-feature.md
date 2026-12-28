# Current Feature: Auth phase 2

## Status

In Review

## Spec

`context/features/auth-phase-2-spec.md`

## Goals

- `EMAIL_VERIFICATION_REQUIRED` (default `True`): `"mandatory"` locally, `"optional"` on Vercel; `HEADLESS_FRONTEND_URLS` as relative paths, so links follow the request's host
- `seed_demo` gives the demo user a verified email; pytest covers both modes (sign-up, unverified sign-in, verifying in the same and another browser, reset)
- "Check your email" after a pending sign-up or sign-in; `/verify-email/:key` with a Confirm button
- `/forgot-password` (same message for any email) and `/reset-password/:key`; "Forgot password?" link
- "Emails aren't delivered in this demo" notice on sign-in, register and forgot-password
- You add `EMAIL_VERIFICATION_REQUIRED=False` in Vercel before the push; live register signs in at once

## Slices

- [x] 1. Backend
- [x] 2. Verification in React
- [x] 3. Password reset in React, then a check (local part; the Vercel variable and live check run at completion)

## Notes

- Depends on 12 (done). No migration.
- Decisions (approved 2026-12-28): default `True`; links not codes; Confirm button; no sign-in after reset; notice without GitHub until 14; enumeration prevention kept; no banner until 15.
- Confirmed from the allauth 65.23.4 source: missing `HEADLESS_FRONTEND_URLS` raises `ImproperlyConfigured` under `HEADLESS_ONLY`; relative paths are made absolute from the request. Mandatory sign-up and unverified login answer 401 with a pending `verify_email` flow. `POST auth/email/verify` signs in only in the browser with the pending flow (else 401). `POST auth/password/request` always 200; `POST auth/password/reset` answers 401 with the new password set.

## Last step

All 3 slices committed (d566b8e, b929ba0, slice 3). Slice 3: /forgot-password, /reset-password/:key, "Forgot password?" link; 167 Vitest; whole step checked locally in both modes (throwaway dev users step13-s2-gvylwm@ (password reset), step13-opt-bdd6d1@example.com). Next: review.
