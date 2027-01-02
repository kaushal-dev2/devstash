# Plans and Limits

Roadmap step 34. Track: **fast**. Approving this spec approves building both slices.

## Why

Steps 35 and 37 (payments) need something for a payment to unlock. This step adds a Free plan with small limits, enforced on the server, and an upgrade page that shows what Pro gives.

**Changed from the original plan (agreed 2027-01-02):** files and images are open to everyone, not Pro-only. Uploads are among the best parts to show in a portfolio, and a locked door would hide them. The limits stay, so Pro still unlocks something real.

## Spec sections to read

- `project-overview.md`: Payments Skeleton → Plans; API rules (errors)
- `coding-standards.md`: Status codes and errors; Money and dates

## Requirements

### Plans

| | Free | Pro: ₹1,000 a year |
| --- | --- | --- |
| Items (snippets, prompts, commands, notes, links) | 50 | Unlimited |
| Collections | 3 | Unlimited |
| Files and images | Yes, not counted | Yes |
| AI features | No | Coming soon |

- The limits and the price live in `settings.py`: `FREE_ITEM_LIMIT = 50`, `FREE_COLLECTION_LIMIT = 3`, `PRO_PRICE_PAISE = 100_000`, `PRO_DURATION_DAYS = 365`.
- A user has Pro while `pro_until` is in the future. The field and `User.is_pro` exist already; an admin can set it in `/admin/`.

### Limits on the server

- A free user creating a 51st item or a 4th collection gets **403** `{"code": "limit_reached", "detail": "..."}`, and nothing is saved.
- **Nothing is ever taken away.** A user over a limit (Pro ran out, or the account is older than the limits) keeps everything and can edit and delete it. Only creating is refused.
- **Two requests at once can't slip past the limit:** the check and the insert run in one transaction with the user's row locked.
- Field errors come first: an invalid item answers 400, whether or not the user is at the limit.

### Endpoints

- **`GET /api/me/`** (signed in):
  ```json
  {
    "email": "ana@example.com",
    "plan": "free",
    "pro_until": null,
    "usage": {
      "items": { "used": 12, "limit": 50 },
      "collections": { "used": 3, "limit": 3 }
    }
  }
  ```
  `limit` is `null` for unlimited. `pro_until` is the date even after it has passed; `plan` says whether it still counts.
- **`GET /api/billing/plans/`** (public, since the homepage shows it in step 38): a list with the Free and Pro plans, each with `id`, `name`, `price_paise`, `currency`, `duration_days`, `item_limit` and `collection_limit`.

### In the app

- **`/upgrade`** replaces the "Not built yet" page. Adapted from DevStash:
  - The user's usage: "You're using 12 of 50 items and 3 of 3 collections. Files and images don't count."
  - Free and Pro cards, with the price and limits from the API, in INR.
  - The Pro button is disabled and reads "Checkout coming soon" until step 35.
  - A Pro user sees "You have Pro until 2 January 2028" instead of the button.
- **At a limit,** the New Item and New Collection dialogs show the server's message with an "Upgrade to Pro" link, and keep what was typed.
- **The top bar's Upgrade link** is hidden for Pro users.
- **The PRO badges** on Files and Images in the sidebar are removed.

## Out of scope

- Paying, orders, and granting Pro from the app (step 35)
- `PATCH /api/me/` and profile or settings pages (S8, S9)
- `features.ai` in `/api/me/` (decision 3)
- Warnings before the limit is reached, or emails about Pro ending
- The demo account's plan (decided in step 43)

## Acceptance criteria

- [x] A free user's 51st item and 4th collection are refused with 403 `limit_reached`. Deleting one allows a new one.
- [x] A Pro user can go past both limits. When Pro has ended, nothing is deleted and everything can still be edited, but creating is refused.
- [x] Uploads work for a free user with 50 items, and don't change the item usage.
- [x] Two simultaneous requests for the last free place save only one.
- [x] `/api/me/` returns the signed-in user's own plan and usage only, and refuses signed-out requests. `/api/billing/plans/` works signed out.
- [x] `/upgrade` shows the plans, prices and usage. No price or limit is written in the frontend.
- [x] Both dialogs show the limit message with a working link to `/upgrade`.
- [x] No PRO badges in the sidebar.
- [x] Works at desktop and mobile widths with no console errors.
- [ ] All checks, E2E and CI pass. (CI runs at the push; the rest pass.)

## Slices

1. **Backend:** the plans, limits, both endpoints, and the changed plan in the docs.
2. **Frontend:** usage, `/upgrade`, the limit message, the badges, and one browser check.

### Slice 1 plan: backend

- **Files:**
  - `config/settings.py`: the four settings, and `billing` in `INSTALLED_APPS`.
  - New app `billing`, without models for now (step 35 adds `Payment`):
    - `plans.py`: a frozen `Plan` dataclass, `get_plans()` and `plan_for(user)`. Everything else asks this file.
    - `serializers.py`, `views.py` (`PlanListView`, `AllowAny`), `urls.py`.
  - `stash/services.py`:
    - `LimitReached` exception, next to `StorageFull`
    - `get_usage(user)`: items that aren't uploads, and collections
    - a check called at the start of the transactions in `create_item` and `create_collection`. It locks the user's row with `select_for_update(no_key=True)`, and only for free users.
  - `stash/views.py`: both `create` actions turn `LimitReached` into the 403 body; `@extend_schema` lists it.
  - `accounts/serializers.py`, `accounts/views.py` (`MeView`), `accounts/urls.py`; `config/urls.py` includes both new URL files.
  - **Docs:** `project-overview.md` (the Plans table and the settings line) and `roadmap.md` (row 34), so they say uploads are for everyone.
- **Tests:**
  - `billing/tests/test_plans_api.py`: signed out works; the prices and limits come from the settings.
  - `accounts/tests/test_me_api.py`: free, Pro and ended Pro; usage counts only the user's own; uploads not counted; signed out refused.
  - `stash/tests/test_limits.py`: at, under and over each limit; Pro; ended Pro can edit and delete; delete then create; uploads at the limit; 400 before 403; another user's items don't count; the user's row is locked (checked on the SQL).
- **Risks:**
  - **Import direction:** `accounts` → `stash` → `billing`. `billing` imports neither, so there's no loop.
  - **The lock:** plain `select_for_update()` would also block unrelated inserts that point at the user. `no_key=True` avoids that.
  - **Existing tests** that create more than 3 collections through the API would now fail; they get a Pro user.
  - No migration is expected.

### Slice 2 plan: frontend

- **Files:**
  - `types/plan.ts` (`Me`, `Usage`, `Plan`), `queryKeys` (`me`, `plans`), `hooks/useMe.ts`, `hooks/usePlans.ts`.
  - `lib/format.ts`: `formatPaise()`, which gives "₹1,000" through `Intl.NumberFormat('en-IN')`.
  - `pages/UpgradePage.tsx` and `components/billing/PlanCard.tsx`, adapted from DevStash's `upgrade-pricing.tsx`. The feature names are text in the frontend; numbers and prices come from the API. Loading and error states.
  - `lib/formErrors.ts`: keeps the error's `code`. New `components/billing/FormError.tsx`: the usual alert, plus the "Upgrade to Pro" link for `limit_reached`. Used by `NewItemDialog` and `CollectionDialog`; the link closes the dialog.
  - `hooks/useItems.ts` and `hooks/useCollections.ts`: creating and deleting also refetch `me`.
  - `components/layout/TopBar.tsx`, `SidebarNav.tsx`, `router.tsx`.
- **Tests:** `formatPaise`; `UpgradePage` as free, Pro, loading and error; the limit message and link in both dialogs; the top bar for free and Pro; no PRO badges. E2E: a fresh user makes 3 collections, is refused the 4th, and follows the link to `/upgrade`.
- **Risks:**
  - Tests that render the whole layout now also request `/api/me/`, so the shared API mock needs it.
  - The top bar must not flash "Upgrade" at Pro users while `me` loads: it shows the link only once the plan is known to be free.
- **Browser check** (throwaway user, deleted afterwards): the 4th collection refused, the link, `/upgrade` as free and as Pro, desktop and 375 px.

## Depends on

- 13 and 31 (both done)

## References

- DevStash (MIT): `components/settings/upgrade-pricing.tsx`, `lib/constants/pricing.ts`

## Decisions to approve

1. **Uploads don't count towards the 50 items.** They delete themselves after an hour, so counting them would make the number jump around, and a free user at 50 items couldn't try uploads.
2. **The limits go live before checkout does.** Between this step and step 35, a free user at a limit can only delete something. You can give yourself Pro in `/admin/` by setting `pro_until`. The alternative is to hold the push until step 35 is done.
3. **`features.ai` waits for the AI skeleton (S11).** Nothing would read it yet.
4. **The `billing` app starts here** instead of in step 35, because `/api/billing/plans/` belongs in it.
5. **No new package, no migration, no new environment variable.**

## Open questions

- None beyond the decisions.
