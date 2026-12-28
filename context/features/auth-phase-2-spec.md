# Auth phase 2: email verification and password reset

Roadmap step 13.

## Why

Step 12 made accounts with no email check and no way back in after a forgotten password. This step adds both through allauth, with emails printed to the server log (nothing is delivered). Verification is required locally, so the flow is real and tested. It stays optional on the live site, because nobody there can read the log.

## Spec sections to read

- `project-overview.md`:
  - Scope (A. Accounts)
  - Email (Console Only)
  - API Design (the `/_allauth/` row)
  - Frontend (Routes)
- `coding-standards.md`: Settings (feature switches), Testing (E2E runs with `EMAIL_VERIFICATION_REQUIRED=False`)

## Requirements

### Backend (`backend/`)

- **The switch:** `EMAIL_VERIFICATION_REQUIRED`, read from the environment.
  - **Default `True`** when unset, the strict choice. Your local `.env` needs nothing.
  - `True` sets `ACCOUNT_EMAIL_VERIFICATION = "mandatory"`, and `False` sets `"optional"`.
  - It goes in `.env.example`, and you add `EMAIL_VERIFICATION_REQUIRED=False` to Vercel Production before the push.
  - Replaces `ACCOUNT_EMAIL_VERIFICATION = "none"` and its `TODO(13)`.
- **Links in the emails:** `HEADLESS_FRONTEND_URLS` with relative paths:
  - `account_confirm_email`: `/verify-email/{key}`
  - `account_reset_password_from_key`: `/reset-password/{key}`
  - `account_signup`: `/register`
  - `account_reset_password`: `/forgot-password` (found in slice 1: allauth's "account already exists" email links there, and sign-up crashed without it)

  allauth turns a relative path into a full URL from the request's host (`render_url`, confirmed in the 65.23.4 source). So links point at whichever site sent them: `localhost:5173` through Vite, `127.0.0.1:8000`, or the live site over HTTPS. There's no new URL setting.

  This is required anyway: with `HEADLESS_ONLY`, allauth raises `ImproperlyConfigured` when a link is needed and the setting is missing. Today a password reset request would crash.
- **Sign in on confirming:** `ACCOUNT_LOGIN_ON_EMAIL_CONFIRMATION = True` (found in slice 1: allauth's default `False` never signs in on confirm). allauth still signs in only the browser that has the pending sign-up or sign-in.
- **Emails:** keep the console backend from step 12. allauth's own email templates are used as they are.
- **The demo user stays usable:** `seed_demo` gives `demo@example.com` a verified, primary `EmailAddress`, so it signs in while verification is required. Other existing users (your superuser, step 12's throwaways) are asked to verify the next time they sign in through the app. The admin login is unaffected, since it doesn't go through allauth.
- **Endpoints used** (under `/_allauth/browser/v1/`, confirmed in the source):

  | Call | Answer |
  | --- | --- |
  | `POST auth/signup`, verification required | 401, with a pending `verify_email` flow in `data.flows`; the email is printed |
  | `POST auth/login`, email not verified, verification required | 401, pending `verify_email`; a new email is printed (allauth allows 1 every 3 minutes) |
  | `GET auth/email/verify`, header `X-Email-Verification-Key` | 200 with the email and user, or 400 for a bad or expired key |
  | `POST auth/email/verify` `{key}` | 200, signed in, if the same browser has the pending sign-up or sign-in; otherwise 401: verified, but sign in |
  | `POST auth/password/request` `{email}` | 200 whether or not the account exists (allauth hides which emails have accounts) |
  | `GET auth/password/reset`, header `X-Password-Reset-Key` | 200 with the user, or 400 for a bad or expired key |
  | `POST auth/password/reset` `{key, password}` | 401, signed out, with the new password set; 400 with errors under `password` if it's too weak |

- **Keep allauth's defaults:**
  - Email links expire after 3 days.
  - Reset keys use Django's password reset timeout.
  - Hiding which emails have accounts stays on.
  - No sign-in straight after a reset.
  - Rate limits stay as they are (`confirm_email`, `reset_password`, `reset_password_from_key`).

### Frontend (`frontend/src/`)

- **A pending verification is a result, not an error.** `useSignIn` and `useSignUp` recognise allauth's 401 with a pending `verify_email` flow, and the form then shows a **"Check your email"** panel: "We sent a link to <email>." The session stays signed out, and other 401s and 400s behave as in step 12.
- **`/verify-email/:key`** (public):
  1. On load, `GET` checks the key. A bad or expired key shows "This link is invalid or has expired", with a "Sign in" link. In required mode, signing in sends a fresh email.
  2. A valid key shows "Confirm <email>" with a **Confirm** button. This follows allauth's own React example: a click, not an automatic POST.
  3. Confirm:
     - **200:** the session is set, and the page goes to `/dashboard`.
     - **401:** "Email confirmed. Sign in to continue", with a link to `/sign-in`.
- **`/forgot-password`** (public): an email field and a "Send reset link" button. Success always shows the same message: "If an account exists for <email>, we've sent a reset link." The sign-in form gets a **"Forgot password?"** link.
- **`/reset-password/:key`** (public):
  1. On load, `GET` checks the key. A bad key shows "This link is invalid or has expired", with a link to `/forgot-password`.
  2. The form has new password and confirm. A mismatch is caught in the browser, and Django's rules show under the field.
  3. Success shows "Password changed", with a "Sign in" link.
- **The notice:** sign-in, register and forgot-password show "Emails aren't delivered in this demo. They're printed to the server log." Step 14 adds "Use Sign in with GitHub" once that exists.
- **Reuse:** `AuthCard`, `TextField`, `FormAlert`, `toFormErrors` and `AuthPageGate` from step 12. The new forms are adapted from DevStash's `forgot-password-form.tsx`, `reset-password-form.tsx` and `verify-email-content.tsx`, with the MIT notice. New types go in `types/auth.ts`, and new calls in `hooks/useAuth.ts`.

### Production

- **No migration:** allauth's tables arrived with step 12.
- **Before the push,** you add `EMAIL_VERIFICATION_REQUIRED=False` to Vercel Production.
- **After the push:**
  - Registering on the live site signs in at once.
  - Forgot-password shows its message.
  - The email appears in the Vercel function logs.

## Out of scope

- Sign in with GitHub, and its sentence in the notice (step 14)
- A "verify your email" banner for signed-in users in optional mode, change password and changing the email (step 15)
- Tuning rate limits and the shared cache (step 16)
- Verification or reset by code instead of links
- Custom email templates or HTML emails, and real delivery (S7)
- Toasts (sonner, step 20)
- Playwright (step 28)

## Acceptance criteria

- [ ] **Locally (required):** registering shows "Check your email", and the runserver log has a `/verify-email/<key>` link. Opening it and clicking Confirm in the same browser signs in, and lands on `/dashboard`.
- [ ] **The same link in another browser** confirms, then asks to sign in. Signing in then works.
- [ ] **An unverified user signing in** sees "Check your email", and a new link is logged.
- [ ] **A bad or expired verification key** shows the invalid-link message.
- [ ] **Locally (required),** registering an existing email shows "Check your email" rather than "already registered", and logs an "account already exists" email. With the switch off, it shows "already registered" as in step 12.
- [ ] **`demo@example.com`** (after re-running `seed_demo`) signs in with verification required.
- [ ] **Forgot password:** the same message for a known and an unknown email. A known email logs a `/reset-password/<key>` link.
- [ ] **That link** sets a new password. Weak and mismatched passwords show messages under the fields. The old password then fails and the new one works.
- [ ] **A used or bad reset key** shows the invalid-link message.
- [ ] **The notice** shows on sign-in, register and forgot-password.
- [ ] **With `EMAIL_VERIFICATION_REQUIRED=False`,** registering signs in at once and a verification email is still logged.
- [ ] **pytest** covers both modes:
  - sign-up, sign-in when unverified, and verifying in the same and another browser
  - reset requests for known and unknown emails, key checks, the reset itself, and weak passwords
  - the seeded demo user being verified
  - link URLs built from the request host

  Step 12's tests run in a stated mode.
- [ ] **Vitest** covers the "Check your email" result, both new pages (valid, invalid, success), the notice and the "Forgot password?" link.
- [ ] **Checks:** all checks pass, and `check --deploy --fail-level WARNING` stays clean.
- [ ] **Live (optional):** registering signs in at once, forgot-password shows its message, and you see the email in the Vercel logs.

## Slices

1. **Backend:**
   - the switch and frontend URLs
   - `seed_demo` verified email
   - `.env.example`
   - pytest for both modes
2. **Verification in React:**
   - the "Check your email" result
   - `/verify-email/:key`
   - the notice
   - Vitest
3. **Password reset in React, then a check:**
   - `/forgot-password` and `/reset-password/:key`, and the "Forgot password?" link
   - Vitest
   - the whole flow in the browser locally
   - at completion: the Vercel variable (you), the push, and the live check

## Depends on

- 12 (done)

## References

- **Read from allauth 65.23.4 source:**
  - `headless/account/views.py` (`VerifyEmailView`, `RequestPasswordResetView`, `ResetPasswordView`)
  - `core/internal/httpkit.py` (`render_url`, `default_get_frontend_url`)
  - `account/internal/flows/manage_email.py` (`assess_unique_email`)
- allauth docs: [headless configuration](https://docs.allauth.org/en/latest/headless/configuration.html) (`HEADLESS_FRONTEND_URLS`), [account configuration](https://docs.allauth.org/en/latest/account/configuration.html)
- DevStash: `src/components/auth/forgot-password-form.tsx`, `reset-password-form.tsx`, `verify-email-content.tsx` and their pages under `src/app/(auth)/`

## Decisions (approved 2026-12-28)

1. **`EMAIL_VERIFICATION_REQUIRED` defaults to `True`** when unset. Local `.env` needs nothing; you add `EMAIL_VERIFICATION_REQUIRED=False` to Vercel Production before the push.
2. **Links, not codes,** matching the `/verify-email/:key` and `/reset-password/:key` routes.
3. **The verify page confirms on a button click,** not automatically, as in allauth's React example.
4. **No sign-in straight after a reset** (allauth's default): "Password changed" and a Sign in link.
5. **The notice reads** "Emails aren't delivered in this demo. They're printed to the server log." Step 14 adds the GitHub sentence.
6. **Keep allauth's enumeration prevention:** with verification required, registering an existing email shows "Check your email".
7. **No "verify your email" banner** for signed-in users in optional mode until step 15.
