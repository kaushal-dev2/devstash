# Current Feature: Payments Phase 2 (Razorpay test mode)

## Status

In Progress

## Spec

`context/features/payments-phase-2-spec.md`

## Goals

- `docs/razorpay-plan.md` answers the research questions, with sources, before any code
- `RazorpayPaymentProvider` behind the existing interface; the mock stays the default
- Only `rzp_test_` keys: the app refuses to start with a live key
- Orders created through Razorpay's API, with a clear 503 when it can't be reached
- A webhook, checked by its signature, that grants Pro even if the browser never comes back; one year per payment however it arrives
- Razorpay's checkout window on `/upgrade`, clearly marked as test mode
- The live site runs Razorpay's test mode

## Slices

- [x] 1. Research: `docs/razorpay-plan.md` (docs only)
- [x] 2. Razorpay on the server: settings and key checks, provider, orders and verify
- [x] 3. Webhook: endpoint, signature check, shared granting function
- [x] 4. Checkout in the app: test-mode dialog, Razorpay's window, browser check with a real test payment

## Notes

- Track: gated. Each slice is planned, approved, built, then stops. Spec approved 2027-01-02 with all seven decisions.
- Depends on 35 (done).
- Research decisions A–E approved 2027-01-02 (`docs/razorpay-plan.md`), including the `razorpay` package, added in slice 2.
- The user creates the Razorpay account and types the keys into `.env` and Vercel. Claude never reads them.
- New variables: `PAYMENT_PROVIDER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. No migration expected.
- No open questions beyond the research questions.

## Last step

Slice 4 committed. All four slices are done (561 pytest, 456 Vitest, 5 E2E, one paid test payment in the browser). Next: the review.
