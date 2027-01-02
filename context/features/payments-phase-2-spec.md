# Payments Phase 2 (Razorpay test mode)

Roadmap step 37. Track: **gated** (from the roadmap). Each slice is planned and approved on its own, then built, then stops.

## Why

Step 35 built the whole upgrade against a pretend bank. This step connects a real one: Razorpay, in test mode. The user sees Razorpay's own checkout window, and the server talks to Razorpay's API, checks its signatures and receives its webhook. That is the integration an Indian product would ship, and test mode moves no money.

## Spec sections to read

- `project-overview.md`: Payments Skeleton, all of it (providers, flow, safety rules); API rules (errors)
- `coding-standards.md`: Swappable providers; Settings; Auth and security (webhook, payment rules); Testing (no external services in tests)
- `context/features/payments-phase-1-spec.md`: requirements and decisions, which still hold

## Requirements

- **Research first** (slice 1): `docs/razorpay-plan.md` answers the questions below with sources. Code starts only after you approve the plan.

### Provider and settings

- `RazorpayPaymentProvider` in `billing/providers/razorpay.py`, behind the same `PaymentProvider` interface. `verify_payment` stays the way a browser payment is checked.
- **Settings from the environment:** `PAYMENT_PROVIDER` (`mock` by default), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. All go in `.env.example`, empty or fake.
- **The app refuses to start** when a key begins with `rzp_live_`, whichever provider is chosen. With `razorpay` chosen it also refuses a key that isn't `rzp_test_…`, or a missing secret. The error names the setting, never its value.

### Endpoints

| Endpoint | Change |
| --- | --- |
| `POST /api/billing/orders/` | With Razorpay, creates the order through its API. The answer gains `key_id` (the public key; null for the mock) |
| `POST /api/billing/verify/` | Same input. With Razorpay it also asks whether the payment was captured; if it's only authorised, 409 with `code: "payment_pending"` (decision B) |
| `POST /api/billing/mock/pay/` | 404 with Razorpay (already built) |
| `POST /api/billing/webhooks/razorpay/` | New. Public, no session: it checks Razorpay's signature over the raw body instead |

- **Razorpay can't be reached, or refuses:** 503 with `code: "payments_unavailable"`. No `Payment` row is saved, and the request has a time limit.
- **The webhook:**
  - A missing or wrong signature gets 400 and changes nothing.
  - A confirmed payment for one of our orders marks it paid and grants Pro, if the amount and currency match our record.
  - It shares one granting function with `verify_payment`, so a browser check and a webhook for the same payment grant one year between them, in either order.
  - Receiving the same event twice changes nothing and answers 200.
  - Events we don't use, and orders we don't know, get 200, so Razorpay doesn't keep resending them.
  - 404 unless the provider is `razorpay`.
- Signatures, secrets and webhook bodies are never logged.

### In the app

- The same "Upgrade to Pro" button. What opens next depends on the order's `provider`: the mock dialog, or Razorpay's.
- **With Razorpay,** a short dialog comes first: it says this is test mode, that no money moves and not to use a real card, and shows the test details to use. "Continue" opens Razorpay's window.
- **Success:** the app sends the signature to `/verify/`, then behaves as in step 35, including "Check again" after a lost answer.
- **Closed or failed:** the dialog says nothing was charged and offers another try.
- Razorpay's script loads only when someone starts a checkout, never on other pages. If it can't load, the dialog says so.
- The app sends Razorpay no name or email (decision 5).

### Tests

- No test calls Razorpay. Backend tests replace the API client; frontend tests use a fake `window.Razorpay`. E2E and CI stay on the mock.

## Out of scope

- Live mode, KYC and real money (S3)
- Refunds, invoices, GST, payment history, saved cards, subscriptions (S4)
- Email receipts
- Blocking the demo account from paying (step 43)

## Acceptance criteria

- [x] `docs/razorpay-plan.md` exists, answers every research question with sources, and is approved.
- [x] Locally, a free user pays in Razorpay's test checkout and becomes Pro for a year.
- [x] A failed or closed checkout leaves the user on Free and lets them try again.
- [x] A forged signature, on verify or the webhook, never grants Pro.
- [x] The browser check and the webhook for one payment, in either order or at the same moment, grant one year.
- [x] The webhook alone grants Pro when the browser never comes back.
- [x] The app won't start with an `rzp_live_` key.
- [x] Razorpay being down gives a clear message and saves nothing.
- [x] The key secret and webhook secret appear in no response, log or frontend bundle.
- [x] The mock still works, and is still the default.
- [x] Works at desktop and mobile widths. All checks, E2E and CI pass.
- [x] After the deploy, a test payment works on the live site, and its webhook arrives.

## Slices

1. **Research:** `docs/razorpay-plan.md`. Docs only, no code.
2. **Razorpay on the server:** settings and key checks, the provider, orders and verify.
3. **Webhook:** the endpoint, its signature check, and the shared granting function.
4. **Checkout in the app:** the test-mode dialog, Razorpay's window, and a browser check with a real test payment.

Each slice is planned in detail only when it starts, so the plan can use what the research found.

### Research questions for slice 1

1. **Account:** what sign-up asks for today, and whether test keys really need no KYC, business details or website.
2. **SDK or plain HTTP:** the `razorpay` package (2.0.2, which brings `requests`): what it adds, Python 3.12 support, time limits, error types, size on Vercel. Or a small client of our own.
3. **Orders API:** fields, limits on `receipt`, whether `notes` are useful, and what happens if a request times out after the order was made.
4. **Signature versus capture:** does a valid checkout signature mean the money was captured, or only authorised? How automatic capture is switched on, and whether `/verify/` must also ask the API for the payment's status.
5. **Webhook:** which event to use (`order.paid` or `payment.captured`), the signature, retries, duplicates, event order, and the answer Razorpay expects.
6. **Failed payments:** one order can have several attempts. Should a failed attempt close our order, or leave it open?
7. **Checkout in the browser:** loading the script, the success, failure and dismiss callbacks, what it asks the user for (phone, email), how it behaves above our dialog and on phones, and whether any of our security headers block it.
8. **Test details:** current test cards and UPI ids for success and failure.
9. **Testing the webhook:** how to send one to a local server, and what to set up for the live site.

## Findings while building

- **Research (slice 1):** `docs/razorpay-plan.md`. Decisions after it, approved 2027-01-02:
  - A: the `razorpay` package, with guards for its weak spots;
  - B: Pro is granted only once the payment is captured, not just signed;
  - C: the site sends `Cross-Origin-Opener-Policy: same-origin-allow-popups`, because `same-origin` cuts off bank popups;
  - D: "Try again" reuses the same Razorpay order, and a failed attempt leaves our payment `created`;
  - E: the webhook listens to `order.paid` only.
- **Slice 2:**
  - A `.env` line written `NAME: value` made django-environ log the whole line, test keys included. `config/env_log.py` now hides the contents, and the exposed secret was rotated.
  - `RAZORPAY_WEBHOOK_SECRET` moves to slice 3, with the webhook that uses it.
  - Razorpay accepts automatic capture with `automatic_expiry_period` and `refund_speed` (checked with a real test order).
- **Slice 3:** a missing webhook secret answers 503 and logs an error, so Razorpay keeps retrying for 24 hours while it's fixed.
- **Slice 4:**
  - Razorpay's window insists on a mobile number. A made-up one (90000 90000) works, and our dialog says so.
  - Cards open the bank's page in a popup. A card payment completed locally with the new header (decision C).
  - The window offered UPI only as a QR code, with no field for `success@razorpay`, so the dialog gives only the test card.
- **Review:**
  - A closed window doesn't prove nothing was paid (UPI can finish later), so the dialog no longer says "Nothing was charged" and checks the plan every 5 seconds until Pro arrives or it's closed.
  - An unknown `PAYMENT_PROVIDER` stops the app from starting, and a malformed answer from Razorpay is a 503 too.
- **Live (2027-01-02):** a test payment on the live site. Razorpay's webhook was answered 200 about 11 seconds before the browser's check, also 200.
- **Phone preview (not our bug):** in the dev tools' device toolbar (Chrome and Edge 159), Razorpay's window fills only 1/DPR of the screen: half at DPR 2, a third at DPR 3. Any frame from another site does the same, shown with a plain page without our code or Razorpay's. In a 390 px window with a true DPR of 3 and no emulation it fills the screen. To preview the checkout, set the DPR to 1 or use a real phone. Not yet tried on a physical phone.

## Depends on

- 35 (done)

## References

- `billing/providers/`, `billing/services.py`, `components/billing/` (step 35)
- Razorpay docs: Python integration steps, Webhooks (validate and test), Test card details

## Decisions (approved 2027-01-02)

1. **Four slices,** starting with research, as in step 30.
2. **The live site uses Razorpay's test mode;** local development and CI keep the mock by default. Going back is one Vercel variable, `PAYMENT_PROVIDER=mock`, and a redeploy. The alternative is to keep the mock live, which is quicker for a visitor but hides the real integration.
3. **Three new secrets and keys plus `PAYMENT_PROVIDER`.** You type them into `.env` and Vercel yourself.
4. **The `razorpay` package is the likely choice,** since the overview names it. It's decided after the research, and added only with your yes.
5. **No personal details go to Razorpay from us.** Its window may ask the user for a phone number, and the dialog says any test number will do if the research confirms it.
6. **Only test keys are accepted,** which is stricter than refusing live ones.
7. **No migration expected:** the `Payment` table already has what's needed. If the research says otherwise, I'll ask.

## Open questions

- None beyond the decisions; the technical unknowns are the research questions above.
