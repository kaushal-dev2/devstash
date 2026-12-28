# Current Feature: Auth phase 1

## Status

In Progress

## Spec

`context/features/auth-phase-1-spec.md`

## Goals

- allauth headless (email only, verification off, `HEADLESS_ONLY`, console email): session, login, signup and logout under `/_allauth/browser/v1/`, shapes and CSRF cookie confirmed from the package source
- Case-insensitive unique email: lowercase on save, `Lower("email")` constraint, migration lowercasing existing emails, admin and allauth sign-in ignore case
- `/api/dev-auth/` removed
- `/sign-in` and `/register` with field errors and safe `next`; `useSession`, `useSignIn`, `useSignUp`, `useSignOut` (clears the cache)
- `RequireAuth` on the signed-in pages; the real email in the user menu; Sign out works
- Production migrated by you before the push; register and sign in work on the live site

## Slices

- [x] 1. Backend accounts
- [x] 2. Sign-in and register pages
- [x] 3. Guard and layout, then a live check (local part; the live check runs after the push)

## Notes

- Depends on 11 (done).
- Decisions (approved 2026-12-28): add `django-allauth[headless]`; verification `"none"` until 13; no name field; inline form errors (no sonner yet); you migrate production before the push.

- Confirmed from the allauth 65.23.4 source: browser views call `get_token()`, so `GET auth/session` sets the CSRF cookie (no extra view). Session 200 `{status, data: {user: {id, display, email, has_usable_password}, methods}, meta: {is_authenticated}}`; signed out 401 with `data.flows`; logout `DELETE session` returns 401. Errors `{status: 400, errors: [{message, code, param}]}`, `param` is `email` or `password` (login mismatch uses `password`).

## Last step

All 3 slices committed (154d29a, beb765b, slice 3). Slice 3: RequireAuth, real email in the menu, Sign out, 403 links to /sign-in; 122 Vitest and 145 pytest pass; whole flow checked locally (throwaway dev user step12-s3-qwzdj1@example.com). Next: review; you migrate production before the push.
