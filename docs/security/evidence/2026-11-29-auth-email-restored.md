# Auth email delivery restored

**Date:** 29 November 2026 (UTC)
**Scope:** Hostinger mailbox authentication, local SMTP verification, Supabase OTP end-to-end delivery.
**Production:** `https://tradingbible.app`
**Project:** Supabase `yxuzrishocchfbofqazt`

This record documents an operational repair. It is not a certification,
audit opinion or legal approval.

## Root cause

The `support@tradingbible.app` mailbox password had drifted from the value in
the API and Supabase SMTP configuration. Hostinger rejected both the local and
production API with:

```text
535 5.7.8 Authentication failed.
```

The mailbox, DNS, SPF, DKIM and the Supabase Send Email hook were otherwise
healthy.

## Repair

- Used the existing local Hostinger API access material to reset the
  `support@tradingbible.app` mailbox password back to the 32-character value
  already present in `apps/api/.env` and the Supabase SMTP configuration.
- Did not change the API env value, the hook secret or the Supabase hook URL.
- Did not print or commit any password, API token or hook secret.

## Verification

1. `npm run smtp:test --prefix apps/api` returned:
   - `ok: true`
   - `accepted: ["support@tradingbible.app"]`
   - `250 2.0.0 OK`
2. The test message arrived in the Hostinger `support@tradingbible.app` inbox.
3. A temporary Supabase user was created for `support@tradingbible.app`, a
   real `POST /auth/v1/otp` request returned `200`, and the branded
   `Your TradingBible sign-in code` email arrived in the inbox. The temporary
   user was deleted immediately afterward.
4. Because Supabase called the production hook at
   `https://tradingbible.app/api/auth/send-email`, this also confirms the
   production API's SMTP credentials are valid again.

## Remaining gate

Public signup is still paused in the web bundle by
`VITE_PUBLIC_SIGNUP_ENABLED=false` and in Supabase by `disable_signup: true`.
Re-enabling both is a separate product decision and requires a fresh production
web build. Email delivery itself is no longer the blocker.

A direct `POST /auth/v1/signup` check still returns
`422 signup_disabled`. The saved Supabase Management API token is invalid, so
the Supabase-side switch could not be flipped from this session. A fresh
management token (or a dashboard change) is required before the UI gate is
opened.
