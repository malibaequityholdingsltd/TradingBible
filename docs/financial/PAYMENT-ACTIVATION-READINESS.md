# Payment activation readiness — Stripe, cards and wallets

**Status:** live Stripe account is charge/payout enabled and card-capable; code uses automatic payment methods. No live charge was made by this check.  
**Last read-only check:** 5 December 2026 (UTC).  
**Command:** `npm run verify:payments` (add `-- --strict` for a failing gate).

This document distinguishes **accepting payments** from **issuing a Mastercard**. They are different programmes.

## 1. Read-only account result

The check reads the Stripe account and payment-method domains without creating a session, customer or charge. It found:

- mode: **live**;
- charges: **enabled**;
- payouts: **enabled**;
- `card_payments`: **active**;
- `transfers`: **active**;
- business type: company;
- payment-method domains: `buy.stripe.com` and `checkout.stripe.com` both report **Apple Pay active** and **Google Pay active**;
- `tradingbible.app` is **not** registered as a Stripe payment-method domain.

No key, account email or full account ID is printed in the report.

## 2. What the code already does

- Checkout Sessions are created **without** hard-coded `payment_method_types`, so Stripe uses automatic payment methods.
- The app uses **Stripe-hosted Checkout**, not a custom Stripe Elements card form.
- The server has a live secret key, publishable key and webhook secret in the API environment.
- The account can accept card payments. Mastercard is a card network routed by Stripe; there is no separate Mastercard switch in the application.

## 3. Apple Pay

### Hosted Checkout

Apple Pay can appear on Stripe-hosted Checkout because Stripe has verified its own `checkout.stripe.com` and `buy.stripe.com` domains. That is the current flow, so no application code change is required for Apple Pay in hosted Checkout.

### Custom domain / Stripe.js / Payment Element

If the product later renders Stripe.js or the Payment Element on `tradingbible.app`, register the domain:

1. Stripe Dashboard → **Settings → Payments → Payment method domains**.
2. Add `tradingbible.app`.
3. Download the domain-association file Stripe provides.
4. Host it at `https://tradingbible.app/.well-known/apple-developer-merchantid-domain-association` (exact path from the Stripe dashboard).
5. Click verify in Stripe.
6. Re-run `npm run verify:payments` and confirm `tradingbible.app` shows `apple_pay=active`.

Do not generate an Apple Pay certificate manually or paste private keys into the repository. Stripe manages the merchant certificate for its integration.

### Device and browser conditions

Apple Pay still depends on the buyer using a supported Apple device/browser, a card in Wallet, the merchant country, currency and the customer's bank. “Apple Pay active” is not a promise that every buyer sees it.

## 4. Mastercard

### Accepting Mastercard

The live Stripe account has `card_payments: active`. That is the capability behind card acceptance. There is no `MASTERCARD_ENABLED` environment variable, and adding one would be misleading. Card network routing, interchange and acceptance are handled by Stripe and the acquiring bank.

### Issuing a TradingBible Mastercard

The card-issuing programme is **not** live. It requires an approved issuer/BIN sponsor, processor, KYC/AML, funding/custody, programme approval and network authorisation. A Stripe account with card acceptance does **not** make TradingBible a Mastercard issuer or programme manager. See `docs/financial/mastercard-card-program-blueprint.md`.

Do not describe the card previews as issued, active, funded or network-approved.

## 5. Price configuration gaps

The read-only check found these environment names absent on the API host:

- `STRIPE_PRICE_PREMIUM_ANNUAL`
- `STRIPE_PRICE_ACADEMY_FAMILY`
- `STRIPE_PRICE_ACADEMY_PRO`
- `STRIPE_PRICE_ACADEMY_TEAM`
- `STRIPE_PRICE_TEAMS`

The route has inline fallbacks for some products and a hard-coded family price ID for one, but a missing price ID is still a launch risk. Before accepting live money, confirm every offered product resolves to the intended Stripe Price object and amount. A fallback amount can drift from the public price page.

Required action:

1. Create or confirm the live Price in Stripe for each offered product.
2. Put the `price_...` ID in the API environment, never in the browser.
3. Re-run `npm run verify:payments`.
4. Run a test-mode checkout for each product and confirm the amount and interval.
5. Only then authorise a live purchase.

## 6. Webhook and fulfilment acceptance

A successful card authorization is not a completed order. Before launch, verify:

- a signed `checkout.session.completed` event reaches `/stripe/webhook`;
- the webhook secret matches the endpoint;
- subscription create/update/delete events update entitlements correctly;
- a duplicate event is idempotent;
- a failed payment does not grant access;
- refunds and cancellations revoke or adjust access correctly;
- the family/team seat redemption path is tested with a real non-admin account;
- wallet deposits credit exactly once.

The existing blocked-item record notes that a correctly signed test event was accepted and an invalid signature rejected in a local harness; real webhook delivery still needs observation.

## 7. Commands

```bash
# Read-only account and domain report
npm run verify:payments

# Fail on warnings (use in a release gate once the price gaps are fixed)
npm run verify:payments -- --strict

# Check the public API health
curl -fsS https://tradingbible.app/api/health
```

## 8. What not to claim

- “Mastercard is live” — false; card **issuance** is not live.
- “Apple Pay is live on tradingbible.app” — only Stripe-hosted Checkout domains are verified; `tradingbible.app` is not registered.
- “Payments are fully tested” — account capability is not a completed purchase, webhook or refund test.
- “All prices are configured” — five price environment names were absent in the read-only check.

## 9. Decision record

| Item | Current |
|---|---|
| Stripe live charges | Enabled |
| Stripe payouts | Enabled |
| Card payments capability | Active |
| Hosted Checkout | Current flow; automatic payment methods |
| Apple Pay on Stripe-hosted domains | Active |
| Apple Pay on `tradingbible.app` | Not registered; only needed for custom Stripe.js/Payment Element |
| Mastercard acceptance | Via Stripe card capability |
| Mastercard issuance | Not live; external programme required |
| Live purchase authorised | No |
| Real webhook delivery observed | Not yet |
