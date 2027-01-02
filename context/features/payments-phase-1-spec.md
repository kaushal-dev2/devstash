# Payments Phase 1 (mock checkout)

Roadmap step 35. Track: **gated** (from the roadmap). Each slice is planned and approved on its own, then built, then stops.

## Why

A free user can reach a limit (step 34) but can't do anything about it: the button says "Checkout coming soon". This step makes the upgrade work from start to finish with a simulated payment. No account, no keys and no money are involved, but the server code is the real thing: orders, signatures, and Pro granted only after the server has checked the payment. Step 37 then swaps in Razorpay's test mode.

## Spec sections to read

- `project-overview.md`: Payments Skeleton, all of it; Data Model → `Payment`; API rules (errors, rate limits)
- `coding-standards.md`: Swappable providers; Queries (`select_for_update`); Status codes and errors; Auth and security (payment rules); Money and dates

## Requirements

### Payment model

- `Payment` as sketched in the overview: UUID id, user, `provider`, unique `provider_order_id`, `provider_payment_id`, `amount_paise`, `currency`, `status` (`created`, `paid`, `failed`), created and updated times.
- Read-only in the admin, so a payment's record can't be edited by accident.

### Provider

- A `PaymentProvider` interface in `billing/providers/`, with `get_payment_provider()` choosing one from the `PAYMENT_PROVIDER` setting. Same pattern as file storage.
- The interface has two jobs: create an order, and check a payment's signature.
- `MockPaymentProvider` signs `order_id|payment_id` with HMAC-SHA256, the scheme Razorpay uses, and compares signatures in constant time.

### Endpoints (all signed in)

| Endpoint | What it does |
| --- | --- |
| `POST /api/billing/orders/` | Creates a `Payment` and a provider order. Takes no input: the price comes from the server. 201 with `provider`, `order_id`, `amount_paise`, `currency` |
| `POST /api/billing/verify/` | Takes `order_id`, `payment_id`, `signature`. If they check out, marks the payment paid and grants Pro. 200 with the same body as `/api/me/` |
| `POST /api/billing/mock/pay/` | Plays the bank. Takes `order_id` and `outcome` (`success` or `failure`). Success returns a payment id and signature; failure marks the payment failed. 404 unless the provider is `mock` |

- **Refusals:**
  - Someone else's order, or an unknown one: 404
  - A wrong signature: 400 field error on `signature`; nothing changes
  - An order that already failed: 400 field error on `order_id`
  - Ordering while already Pro: 403 with `code: "already_pro"`
  - More than 10 orders in an hour: 429
- **Granting Pro:**
  - In one transaction, with the payment's row and then the user's row locked.
  - `pro_until` becomes 365 days from now, or from the current `pro_until` if that is later, so paid time is never lost.
  - **Verifying the same payment twice grants one year, not two.** The second call gives the same successful answer, so a lost response is safe to retry.
- Signatures and secrets are never logged.

### In the app

- On `/upgrade`, a free user's button reads "Upgrade to Pro" with the price from the API. It creates an order and opens the mock checkout dialog.
- **The dialog** shows the amount, says clearly that it's a simulation and no money moves, and offers "Simulate success", "Simulate failure" and Cancel.
- **Success:** the browser sends the signature to `/verify/`, then shows a toast, closes the dialog, and the page shows "You have Pro until …". The top bar's Upgrade link disappears.
- **Failure:** the dialog says the payment failed and nothing was charged, and offers "Try again", which makes a new order.
- Buttons are disabled while a request runs, and errors appear in the dialog.

## Out of scope

- Razorpay, its SDK and keys, the webhook, and the `rzp_live_` check (step 37)
- Payment history, receipts, invoices, GST, refunds, coupons
- Renewing while Pro is still running, auto-renewal, or a reminder before Pro ends
- Blocking the demo account from paying (step 43)

## Acceptance criteria

- [x] A free user at the collection limit upgrades through the mock checkout, then creates a 4th collection.
- [x] Simulating failure leaves the user on Free and lets them try again.
- [x] A changed signature, payment id or order id never grants Pro.
- [x] Verifying the same payment twice, one after the other or at the same moment, grants one year.
- [x] User B can't pay or verify user A's order (404). Signed-out requests get 403.
- [x] An amount sent by the browser is ignored: the payment uses the server's price.
- [x] An 11th order within an hour gets 429.
- [x] The mock payment endpoint answers 404 when the provider isn't `mock`.
- [x] Works at desktop and mobile widths with no console errors.
- [x] All checks, E2E and CI pass.
- [x] After the deploy, the mock upgrade works on the live site.

## Slices

1. **Orders:** the `Payment` model, migration and admin; the provider interface with the mock; `POST /api/billing/orders/` with its rate limit.
2. **Paying and verifying:** `POST /api/billing/mock/pay/`, `POST /api/billing/verify/`, and granting Pro.
3. **Checkout in the app:** the button, the dialog, the E2E test and one browser check.

Each slice is planned in detail when it starts, as the gated track requires.

## Depends on

- 34 (done)

## References

- `billing/plans.py` and `stash/providers/` (the patterns to follow)
- DevStash (MIT): `components/settings/upgrade-pricing.tsx`. Its Stripe code isn't reused.

## Decisions (approved 2027-01-02)

1. **The mock "bank" is a server endpoint.** A signature made in the browser would need the secret in the browser. Keeping it on the server means the verify code is exactly what Razorpay will use.
2. **The mock runs on the live site too,** so anyone signed in there can give themselves Pro without paying. That is the point of a demo, and the dialog says no money moves.
3. **No new environment variable.** The mock's secret is derived from Django's `SECRET_KEY`, and `PAYMENT_PROVIDER` is a plain setting until step 37 adds real choices.
4. **The order limit counts rows in the database,** like the upload limit, because DRF's own counters are separate on each Vercel instance. The coding standards get a second named exception.
5. **Paying adds time to what's left** instead of replacing it. The overview says "now + 365 days"; its text gets updated.
6. **No new package.** Python's `hmac` is enough.
7. **One migration** (`billing.0001_payment`), which you run on production by hand before the push.

## Open questions

- None.
