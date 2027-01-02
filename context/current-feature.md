# Current Feature: Payments Phase 1 (mock checkout)

## Status

In Progress

## Spec

`context/features/payments-phase-1-spec.md`

## Goals

- `Payment` model, read-only in the admin, behind a `PaymentProvider` interface with a mock that signs like Razorpay
- `POST /api/billing/orders/`: the server sets the price; refused for Pro users; 10 an hour per user
- `POST /api/billing/mock/pay/` plays the bank; only when the provider is `mock`
- `POST /api/billing/verify/`: checks the signature, then grants a year of Pro, once per payment, added to any time left
- `/upgrade`: a checkout dialog with success, failure and try again, clear that no money moves

## Slices

- [x] 1. Orders: model, migration, admin, provider, orders endpoint with its rate limit
- [x] 2. Paying and verifying: mock pay and verify endpoints, granting Pro
- [x] 3. Checkout in the app: button, dialog, E2E test, browser check

## Notes

- Track: gated. Each slice is planned, approved, built, then stops. Spec approved 2027-01-02 with all seven decisions.
- Depends on 34 (done).
- No new package or environment variable. One migration (`billing.0001_payment`), run on production by hand before the push.
- No open questions.

## Last step

Reviewed: no bugs, three nits fixed (501 pytest, 448 Vitest, 5 Playwright). Next: the explanation, then complete.
