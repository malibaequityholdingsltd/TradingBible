# User privilege hardening and fund workspace entitlement — 5 December 2026

**Scope:** Supabase `public.users` self-write path, admin authorization, fund workspace access, admin user editing and production rollout.
**Commit:** `a74a922` on `origin/rewrite`.
**Production assets:** `assets/index-DEAOP9a5.js`, `assets/index-Wjq8d_Nx.css`, `assets/FundAccessGate-BCR7ousq.js`, `assets/AdminPortal-w93_LMxR.js`, `assets/HedgeFundPortalPage-BJw8SC6z.js`.
**Status:** Application and API changes are live. The database trigger in `deploy/APPLY_USER_PRIVILEGE_HARDENING.sql` was applied to production on 5 December 2026 through the Supabase Management API and verified. A fresh Supabase CLI login replaced the expired stored token for this operation.

## Critical finding

The baseline `users_rls_default` policy lets an authenticated user update their own `public.users` row. The policy does not restrict columns, and the row also carries authorization data:

- `role` (`admin` is used by admin RLS checks)
- `plan`, subscription fields and academy access
- `user_settings.staff.hired` (used by `isStaffUser` and `require-plan`)
- `user_settings.suspended`

A disposable authenticated account was used to reproduce the issue. Patching its own row returned success for all three writes:

| Test write | Before | Result |
|---|---|---|
| `role = 'admin'` | `user` | `200` / stored as `admin` |
| `plan = 'professional'` | `free` | `200` / stored as `professional` |
| `user_settings.staff.hired = true` | absent | `200` / stored |

The test accounts were deleted immediately afterwards. No real account or production data was altered.

## Fixes shipped

### 1. Database guard (applied and verified)

`supabase/migrations/20261205000000_harden_user_privileges.sql` and `deploy/APPLY_USER_PRIVILEGE_HARDENING.sql` add a `before insert or update` trigger on `public.users`.

- Service-role writes used by the admin API, billing webhooks and hiring remain allowed.
- Authenticated inserts are forced to `role = 'user'`, no paid plan, no subscription/academy entitlement and no staff/suspension settings.
- Authenticated updates preserve `email`, `role`, `plan`, subscription fields, `paddleCustomerId`, academy access and `trial_ends_at`.
- Sensitive `user_settings` keys (`staff`, `suspended`, `suspendedAt`, `suspendedReason`, `suspendedDetail`, `fundAccess`, `fund_access`) are restored from the stored row.
- A `SECURITY DEFINER` RPC called by a user is still treated as the user, because the guard reads the JWT role (`auth.role()`), not the database `current_user`.

### 2. Fund workspace entitlement

- `hasFundAccess()` in `apps/web/src/lib/entitlements.js` grants access only to admins, hired staff and accounts explicitly approved in Supabase Auth `app_metadata`.
- `FundProtected` in `apps/web/src/App.jsx` sends anonymous visitors to login and shows `FundAccessGate` to signed-in accounts without approval. It does not bounce admins to `/admin`.
- `apps/web/src/components/FundAccessGate.jsx` explains the restriction, offers a support request link and sets `noindex,nofollow`.
- `apps/web/src/lib/pocketbaseClient.js` maps `app_metadata.fundAccess` and no longer treats a self-writable `public.users.role` as admin proof.
- `PATCH /api/admin/users/:id/fund-access` stores approval in `app_metadata` with `fundAccessUpdatedAt` and `fundAccessUpdatedBy`. Users cannot write `app_metadata` themselves.
- Admin Users now shows a Fund badge, exposes an approval checkbox in Edit User and reports the approval in the detail view.

### 3. Admin and billing hardening

- `assertAdmin` now trusts only allowlisted owner emails and server-controlled `app_metadata.role`, not `public.users.role`.
- The owner accounts were given `app_metadata.role = 'admin'`. Two leftover QA accounts with public `role = admin` were deleted.
- Removed client-side `updateProfile({ plan })` calls from Billing and Pricing. Plan state is written by the Stripe/Paddle webhooks and server-side wallet flow, not by the browser.
- Fixed the admin profile endpoint so first/last name update Auth `user_metadata`, while date of birth and phone update `user_settings` instead of failing on non-existent `users` columns.

## Verification

| Check | Result |
|---|---|
| `npm run lint --prefix apps/web` | Passed. |
| `npm run lint --prefix apps/api` | Passed. |
| `npm run test --prefix apps/web` | 13 files / 64 tests passed. |
| `npm run build --prefix apps/web` | Passed; 3,084 modules. |
| `npm run verify` | Academy 17 paths / 76 courses / 347 lessons; public routes 78 / 72 sitemap / 72 llms / 4 notes; release guards passed; security audit passed for 1,570 tracked files with two known large-file skip warnings. |
| Local fund gate | Anonymous → `/login?next=…`; normal member → gate; approved account → portal; admin → portal. |
| Local admin UI | Checkbox approved a disposable account; `app_metadata.fundAccess` became `true` with the approving admin's email. |
| Production API | `PATCH /hcgi/api/admin/users/:id/fund-access` returned 200; non-admin attempt returned 403. |
| Production fund gate | Anonymous → login; normal member → gate; approved account and admin → portal; no page errors. |
| Production admin UI | Checkbox save produced `app_metadata.fundAccess = true`; no page errors. |
| Post-trigger self-update | `role`, `plan`, `academyAccess` and `user_settings.staff` stayed at their stored values; the non-sensitive `tutorialDone` preference still changed. |
| Post-trigger service-role write | `role = 'trader'` and `plan = 'premium'` succeeded through the service role. |
| Post-trigger admin API | Profile edit and fund approval returned 200; stored role/plan/metadata were correct; a member self-update returned the stored role/plan, not the attempted admin/professional values. |
| Production assets | `index-DEAOP9a5.js`, `FundAccessGate-BCR7ousq.js`, `AdminPortal-w93_LMxR.js` served. |

Production backups created before rollout:

- `/var/www/tradingbible/backups/admin.js.20261205T045321Z.bak`
- `/var/www/tradingbible/backups/web-dist.20261205T045321Z.tgz`

## Database verification

The trigger is installed on `public.users`. A disposable account was used to repeat the original attack after installation:

- The self-update request returned 200, but the stored row remained `role = 'user'`, `plan = 'free'`, `academyAccess = false` and no `staff` object.
- The non-sensitive `tutorialDone` preference still changed normally.
- A service-role write to `role = 'trader'` and `plan = 'premium'` succeeded, confirming the admin/billing path is not blocked.
- The live admin API profile edit and `fund-access` approval both returned 200 after the trigger. The member's attempted self-update returned the stored `trader`/`premium` values, not the attempted `admin`/`professional` values.

The test accounts were deleted afterwards. The old token in `/Users/malibagt/.config/tradingbible/supabase-token` remains expired and should be replaced or removed; the CLI login token is stored in the macOS keychain.

## Honest limits

- This change does not create a fund vehicle, AUM, track record, investor offering, fund seat or subscription.
- `fundAccess` is an operational workspace approval, not an LP/investor entitlement. A separate LP/investor model is still required if that workspace ever holds real investor data.
- The current fund portal remains browser-local; no server-side fund records exist.
