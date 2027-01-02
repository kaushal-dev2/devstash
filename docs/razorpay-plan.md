# Razorpay plan: test mode (step 37)

Research slice of roadmap step 37. Sources were checked on 2027-01-02. Two throwaway experiments ran in a scratchpad: the `razorpay` package with made-up keys against a local fake server, and a popup test in Chromium. No account was created, no real key was used, and nothing was installed in the project.

## Summary

- **Account:** test mode works as soon as sign-up is complete. KYC and a website are needed for live mode only.
- **Package:** use `razorpay` 2.0.2. It adds one package, because `requests` is already installed for allauth. It has three weak spots, which our provider file must cover.
- **A valid signature is not enough.** It proves Razorpay sent the payment, but the money may be only *authorised* (reserved), not *captured* (taken). Razorpay says to deliver only after capture, so `/verify/` also asks Razorpay for the payment's status.
- **Webhook:** one event, `order.paid`, which is sent after capture. Events can arrive twice, late or out of order. Our own payment row makes that safe.
- **A failed attempt doesn't end the order.** One Razorpay order allows many attempts and at most one success, so "Try again" reuses the order.
- **A header on the live site would break bank popups.** Django sends `Cross-Origin-Opener-Policy: same-origin`. The Vite dev server doesn't, so this would work locally and fail only when live.
- **No migration.**

Decisions A–E at the end were approved on 2027-01-02 as recommended.

## Answers

### 1. Account

- **Sign-up** asks for an email or phone number, a password, an OTP and a business type. The next screens ask for business details and a PAN; those are the KYC part.
- "The Test mode is available to you as soon as you complete the sign-up process. You can use Test mode as long as you want."
- Test API keys need no website; live keys do.
- The key secret is shown once. If it's lost, it has to be rotated.
- **To test (you, before slice 2):** that the dashboard lets you skip the business and PAN screens. If it insists on a PAN, stop there and tell me: the mock can stay.

### 2. SDK or plain HTTP

| Option | Verdict |
| --- | --- |
| **`razorpay` 2.0.2** (MIT, 2026-12-18) | **Recommended.** Official, named in the overview, and adds only itself. Works on Python 3.12 (tested). |
| Own client with `requests` | About 40 lines for two calls and two signature checks. Cleaner logs, but it's payment code we'd maintain ourselves. |

**Weak spots found in its source and confirmed by running it:**

| What it does | What we do |
| --- | --- |
| No time limit by default, so a stuck request would hang | Pass `timeout=10` on every call |
| A non-ASCII signature raises `TypeError`, which would be a 500 | Treat it as a wrong signature |
| A non-JSON error page, a timeout and a refused connection each raise a different `requests` error | Catch `requests.RequestException` and the package's own errors, and turn them into one `PaymentsUnavailable` |

It also `print()`s a line on connection errors. The line holds the error, not the keys, so we can live with it. Its automatic retries stay off (the default).

### 3. Orders API

- `POST /v1/orders` with `amount` (integer paise, at least 100), `currency`, and `receipt` (at most 40 characters, unique). Our payment's UUID is 36 characters, so it fits as the receipt and links the two records.
- `notes` aren't needed. We send nothing about the user.
- **A timeout after Razorpay made the order** leaves an unused order there. That's harmless: nobody has its id, so nobody can pay it. We save a `Payment` only after Razorpay answers.

### 4. Signature versus capture

- Checkout returns a payment id, order id and signature once a payment is **authorised**.
- Payments are captured automatically by default. The bank can be slow, though, and uncaptured payments are refunded after the capture period.
- Razorpay: "You should deliver the products or services to your customers only after the payment is captured."

**So `/verify/` with Razorpay does this:**
1. Check the signature, using the order id from our database.
2. Ask `GET /v1/payments/{id}` for the payment, before any row is locked.
3. Grant Pro only if it is `captured` and its order, amount and currency match ours.
4. If it's only `authorized`, answer that it's still being confirmed. "Check again" in the dialog already handles this, and the webhook grants Pro by itself when the capture arrives.

An order that is already paid skips the API call, so repeats stay quick.

The order also asks for automatic capture explicitly (`payment.capture = "automatic"`), so the code doesn't depend on a dashboard setting. **To test (slice 2):** which `capture_options` are required with it.

### 5. Webhook

- **Event:** `order.paid`. It and `payment.captured` are both sent on capture, but `order.paid` carries the order and the payment together.
- **Signature:** the `X-Razorpay-Signature` header, a hex HMAC-SHA256 of the **raw** body with the webhook's own secret, which is not the API key secret. The body must be checked before it's parsed.
- **Answer:** any 2xx within 5 seconds. Anything else is retried for 24 hours, and then the webhook is switched off. Ours makes no API calls. If a cold start is too slow, the retry is safe.
- **Duplicates:** delivery is "at least once", and the order of events isn't guaranteed. The `x-razorpay-event-id` header identifies an event, but we don't need to store it: the locked payment row already shows whether the year was granted.

| The webhook receives | Answer |
| --- | --- |
| A missing or wrong signature | 400 |
| `order.paid` for our order, amounts match | Grant Pro, 200 |
| The same event again, or one the browser already confirmed | 200, no change |
| An unknown order, or another event type | 200, no change |
| Amounts that don't match | 200, no change, and an error in the log with our payment id only |
| Anything while the provider is `mock` | 404 |

The payload contains the payer's email and phone number, so it's never stored or logged.

### 6. Failed payments

- An order can have any number of attempts, but only one can succeed.
- So a failed attempt leaves our `Payment` as `created`. Our `failed` status stays for the mock only.
- We don't subscribe to `payment.failed`.
- "Try again" reopens the window with the same order, which also saves the user's hourly order limit.

### 7. Checkout in the browser

- The script is `https://checkout.razorpay.com/v1/checkout.js` (65 kB). It's loaded when someone continues to payment. Razorpay updates it in place, so its contents can't be pinned with an integrity hash.
- **Callbacks:** `handler` (success), `modal.ondismiss` (closed), and the `payment.failed` event. Razorpay's window offers its own retry after a failure.
- **Our dialog must close before Razorpay's window opens.** Radix dialogs trap the keyboard focus and block clicks outside them, which would include Razorpay's window. Our dialog comes back on dismiss, failure or success.
- **The header problem,** tested in Chromium with a page, a payment frame from another site, and a popup opened by that frame:

| `Cross-Origin-Opener-Policy` | Does the popup's answer arrive? |
| --- | --- |
| Not sent (local Vite) | Yes |
| `same-origin` (the live site today) | **No** |
| `same-origin-allow-popups` | Yes |

  The last value still isolates DevStash from sites that open it, and relaxes only the popups it opens. It must apply to the whole site, because moving between pages in a React app doesn't load new headers.
- Our other headers don't get in the way: `X-Frame-Options: DENY` is about others framing us, and there is no Content-Security-Policy. If step 39 adds one, it must allow Razorpay.
- **Some in-app browsers** (Instagram, Facebook Messenger) don't support this window. Accepted for a demo.
- **To test (slice 4):** whether the window insists on a phone number, whether a made-up one works, and the layout on phones.

### 8. Test details

| To get | Use |
| --- | --- |
| Success | Visa `4100 2800 0000 1007`, any future date, any CVV, then an OTP of 4–10 digits |
| Failure | The same card with an OTP of fewer than 4 digits, or Visa `4100 2800 0006 0003` (declined) |
| Success by UPI | `success@razorpay` |
| Failure by UPI | `failure@razorpay` |

In test mode, cancelling a UPI payment counts as a success, so the dialog suggests the card.

### 9. Testing the webhook

- **Locally:** tests send bodies signed with a test secret. Razorpay can't reach `localhost`, and it blocks many tunnel services, so a tunnel isn't worth it.
- **For real:** on the live site after the deploy. In the dashboard's test mode, you add the webhook URL, a long random secret and the `order.paid` event. The dashboard asks for an OTP, which in test mode is always `754081`.
- Vercel previews have no environment variables, so they can't be used for this.
- If the live site goes back to the mock, switch the webhook off in the dashboard as well.

## Recommended approach (slices 2–4)

**Slice 2: Razorpay on the server**
1. Add `razorpay` (with your yes).
2. Settings `PAYMENT_PROVIDER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, with the start-up checks. Update `.env.example`.
3. The provider interface grows: `create_order` takes a receipt, and a new method says whether a payment was captured for the right amount. The mock always says yes.
4. `RazorpayPaymentProvider`, with the three guards from question 2.
5. `verify_payment` asks for the capture before it locks anything. The part that grants the year becomes its own function, for the webhook to share.
6. New answers: 503 `payments_unavailable`, and 409 `payment_pending`. `key_id` joins the order's answer.

**Slice 3: webhook**
1. `POST /api/billing/webhooks/razorpay/`, with the table from question 5.
2. Tests for both orders of arrival, duplicates and forged bodies, and a real race check between verify and the webhook.

**Slice 4: checkout in the app**
1. The test-mode dialog with the card details, then Razorpay's window.
2. The popup header.
3. A real test payment locally. Then, after the deploy, one on the live site with its webhook.

**What you do:** create the account and test keys (before slice 2), put them in `.env`, and later add them and the webhook to Vercel and the dashboard.

## Limits, costs and risks

- **Cost:** ₹0. Test mode is free and has no end date.
- **Sign-up might ask for more than the docs say** (question 1). Checked before any code depends on it.
- **The popup fix can only be proven live,** since Vite doesn't send the header. Slice 4 also checks Django's response in a test.
- **Razorpay's script runs inside our page,** like any payment script. It loads only for someone who is paying.
- **Visitors might type a real card.** Test keys can't charge it, but the dialog tells them not to.

## Rejected options

- **Trusting the signature alone:** simpler, but it grants Pro before the money is taken.
- **Waiting only for the webhook:** the user would pay and see nothing happen, and local development couldn't work at all.
- **Redirecting with `callback_url`:** needed for some in-app browsers, but it's a second flow to build and secure.
- **Storing webhook event ids:** needs a table, and the payment row already prevents a second grant.

## Decisions (approved 2027-01-02, as recommended)

- **A. Add the `razorpay` package** (2.0.2), with guards for its weak spots.
- **B. `/verify/` also checks that the payment was captured.** A payment that is only authorised gets 409 `payment_pending`, a new row in the coding standards' table, and "Check again" in the dialog.
- **C. Change the live site's popup header** to `same-origin-allow-popups`. This slightly relaxes a security default, for popups DevStash itself opens.
- **D. "Try again" reuses the same Razorpay order,** instead of making a new one as the mock does.
- **E. Listen to one webhook event,** `order.paid`.

## Sources

All checked on 2027-01-02.

- Razorpay docs:
  - [Set up an account](https://razorpay.com/docs/payments/set-up/), [Test and live modes](https://razorpay.com/docs/payments/dashboard/test-live-modes/), [API keys](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)
  - [Create an order](https://razorpay.com/docs/api/orders/create/), [Orders](https://razorpay.com/docs/payments/orders/)
  - [Capture settings](https://razorpay.com/docs/payments/payments/capture-settings/), [Capture settings with the Orders API](https://razorpay.com/docs/payments/payments/capture-settings/api/)
  - [Python integration steps](https://razorpay.com/docs/payments/server-integration/python/integration-steps/), [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), [Checkout best practices](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/best-practices/)
  - [Webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/), [Validate and test webhooks](https://razorpay.com/docs/webhooks/validate-test/), [Webhook best practices](https://razorpay.com/docs/webhooks/best-practices/), [Webhook FAQs](https://razorpay.com/docs/webhooks/faqs/), [Order events](https://razorpay.com/docs/webhooks/orders/)
  - [Test cards](https://razorpay.com/docs/payments/payments/test-card-details/), [Test UPI ids](https://razorpay.com/docs/payments/payments/test-upi-details/)
- Source code: [razorpay-python](https://github.com/razorpay/razorpay-python) (`client.py`, `utility.py`, changelog)
- Our own live site's response headers, and the two experiments described above
