# Auth phase 3: sign in with GitHub

Roadmap step 14.

## Why

Emails aren't delivered in this demo, so an email account is a step people may not finish. Signing in with GitHub takes two clicks and needs no email. It's also the sign-in a developer audience expects, and the notice from step 13 already points to it.

## Spec sections to read

- `project-overview.md`:
  - Scope (A. Accounts)
  - Tech Stack (the Auth row)
  - API Design (the `/_allauth/` row)
  - Email (Console Only), for the notice
  - Frontend (Routes: `/sign-in`, `/register`)
- `coding-standards.md`: Settings (secrets from the environment), Testing

## Requirements

### Backend (`backend/`)

- **Package (found in slice 1, approved):** the GitHub provider needs `requests` and `oauthlib`, so the dependency becomes `django-allauth[headless,socialaccount]`.
- **Apps:** add `allauth.socialaccount` and `allauth.socialaccount.providers.github`. This needs a migration for allauth's social account tables, on the development branch now and on production at the push. You run the production one, as in step 12.
- **Keys from the environment, not the admin:**
  - `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` go into `SOCIALACCOUNT_PROVIDERS["github"]["APP"]`, with no `SocialApp` row in the database.
  - **When they're unset, GitHub is simply off.** allauth doesn't list it, and tests and fresh clones keep working.
  - `.env.example` gets both names with fake values. You put the real ones in your `.env` and in Vercel; I never read them.
- **Two GitHub OAuth apps, both created by you.** A GitHub OAuth app takes one callback URL:

  | App | Homepage | Callback URL |
  | --- | --- | --- |
  | DevStash local | `http://localhost:5173` | `http://localhost:5173/accounts/github/login/callback/` |
  | DevStash | `https://devstash-five-pearl.vercel.app` | `https://devstash-five-pearl.vercel.app/accounts/github/login/callback/` |

  allauth builds the callback from the request's host, and Vite keeps the browser's host (`changeOrigin: false`). So local GitHub sign-in works through Vite at `localhost:5173`, not at `127.0.0.1:8000`.
- **URLs:**
  - Add `path("accounts/", include("allauth.urls"))`. With `HEADLESS_ONLY`, it serves only the provider routes (`/accounts/github/login/` and `/accounts/github/login/callback/`), with no allauth HTML pages (confirmed in the 65.23.4 source).
  - Leave `accounts` out of the React catch-all, and add it to the Vite proxy.
- **Settings** (names confirmed in the source):
  - `SOCIALACCOUNT_EMAIL_AUTHENTICATION = True` and `SOCIALACCOUNT_EMAIL_AUTHENTICATION_AUTO_CONNECT = True`. A GitHub sign-in whose **GitHub-verified** email matches an existing account signs in to that account and links GitHub to it (decision 2).
  - `SOCIALACCOUNT_STORE_TOKENS = False` (the default). We never call GitHub's API after sign-in, so no token is kept.
  - The `user:email` scope (allauth's default for GitHub), so private emails still arrive.
  - A GitHub sign-in counts as verified. allauth takes GitHub's verified flag, so required verification asks nothing more.
  - `HEADLESS_FRONTEND_URLS` gains `socialaccount_login_error: "/auth/callback"` and `socialaccount_signup: "/auth/callback"`. With `HEADLESS_ONLY`, a missing entry raises `ImproperlyConfigured`, as found in step 13.
- **Endpoints used** (under `/_allauth/browser/v1/`):

  | Call | Answer |
  | --- | --- |
  | `GET config` | Lists `github` among the providers when the keys are set. The exact shape is to confirm in slice 1. |
  | `POST auth/provider/redirect`: a real **form post**, not JSON, with `provider`, `callback_url`, `process=login` and the CSRF token | 302 to GitHub. Back at `/accounts/github/login/callback/`, allauth signs in and redirects to `callback_url`. On failure it adds `?error=…`. |

### Frontend (`frontend/src/`)

- **A "GitHub" button** on `/sign-in` and `/register`, under an "Or continue with" divider, adapted from DevStash's `github-auth-section.tsx` (MIT notice).
  - It's a plain HTML form that posts to `auth/provider/redirect`, because the browser has to leave the page for GitHub. The CSRF token is read from the cookie into a hidden field.
  - `callback_url` is `/auth/callback?next=<next>`, with `next` passed through `safeNext`.
  - **Only shown when allauth lists GitHub.** A hook reads `GET config` once (TanStack Query, cached).
  - **The GitHub mark is an inline SVG.** lucide-react 1.x has no brand icons, so no new package.
- **`/auth/callback`**, a public page:
  - **No `error`:** refetch the session, then go to `next` (or `/dashboard`).
  - **`error`:** "GitHub sign-in didn't finish", with allauth's error code in plain words (`cancelled`, or anything else as "try again") and a link back to sign in.
  - **A pending `verify_email` flow** (found in slice 1: an existing account whose email isn't verified yet, while verification is required): the "Check your email" panel from step 13.
  - **A pending `provider_signup` flow** (GitHub gave no usable verified email): "GitHub didn't share a verified email we can use. Register with email instead", with a link to `/register` (decision 5).
- **The notice** gains "Use Sign in with GitHub." when the GitHub button shows, closing step 13's `TODO(14)`.

## Out of scope

- Linking or unlinking GitHub from a profile page, or showing linked accounts (S8 account settings)
- A provider signup form that asks for an email
- Other providers
- Setting a password on a GitHub-only account. "Forgot password" already works for that, since allauth sends a reset to the verified email.

## Acceptance criteria

- [ ] With no GitHub keys, no button shows, and every existing test passes.
- [ ] Through Vite, with the local keys: GitHub → authorise → `/dashboard`, signed in. A second sign-in uses the same account.
- [ ] Signing in with GitHub when an email account with the same verified email exists signs in to that account (same id), with GitHub linked.
- [ ] Cancelling on GitHub's page lands on `/auth/callback` with the "didn't finish" message.
- [ ] `?next=` survives the trip to GitHub and back.
- [ ] The notice shows the GitHub sentence only when the button shows.
- [ ] pytest covers the redirect (302 to `github.com` with our `client_id` and callback) and the callback, with GitHub's HTTP calls mocked: new user, existing-email link, and the error redirect.
- [ ] Live: GitHub sign-in works on the Vercel URL after you add the keys and run the migration.

## Slices

1. **Backend:** apps and migration, keys from the environment, URLs, catch-all and proxy, settings; pytest with GitHub mocked; confirm the `config` shape.
2. **React:** config hook, GitHub button, `/auth/callback`, the notice sentence, tests.
3. **The real check:** you create the local OAuth app and add its keys to `.env`. I check through Vite in the browser. At completion: the production app, Vercel variables, migration, live check.

## Depends on

- 12 (done)

## References

- DevStash: `src/components/shared/github-auth-section.tsx` (MIT)
- allauth 65.23.4 source: `headless/socialaccount/`, `socialaccount/providers/github/`, `socialaccount/app_settings.py`

## Decisions (approved 2026-12-28)

1. **Keys in environment variables,** not a `SocialApp` row in the admin: no setup step in the database, and the same as every other secret here.
2. **Link to an existing account by verified email** (`EMAIL_AUTHENTICATION` plus `AUTO_CONNECT`). GitHub verifies emails, and allauth uses only verified ones for this.
   - **The alternative:** refuse with "an account with this email exists, sign in with your password". It's safer only against a provider that lies about verification, and that's a worse experience.
3. **Two OAuth apps** (local and production), since each takes one callback URL. Local sign-in is checked through Vite.
4. **Hide the button when the keys are missing,** instead of showing a button that fails.
5. **No provider signup form.** If GitHub gives no usable verified email, send them to register with email.
6. **The GitHub sentence in the notice only when the button shows.**
7. **An inline SVG for the GitHub mark,** with no new package.
