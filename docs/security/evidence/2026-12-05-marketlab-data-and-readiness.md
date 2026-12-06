# Evidence record — MarketLab data stack and external readiness

**Date:** 5 December 2026 (local), 6 December 2026 UTC for the final command run.  
**Operator:** automated workspace agent, local workstation.  
**Scope:** public MarketLab routes, provider adapters, read-only external readiness checks, release verification and production deployment.  
**Production change:** SPA and API source deployed on 6 December 2026 UTC after a pre-deploy backup; PM2 restarted and smoke-tested. No live charge, vendor installation or real-member login test was performed.

## 1. What changed

- Added the public MarketLab suite: `/markets/screener`, `/markets/heatmaps`, `/markets/calendars`, `/markets/news`, `/markets/portfolios`, `/markets/yield-curves`, `/markets/options`, `/markets/macro`, `/pine`, `/mcp`.
- Added keyless adapters for Nasdaq screeners/calendars/options, Yahoo quotes/candles/options fallback, CNBC quote fallback, Binance, CoinGecko, DexScreener, US Treasury, World Bank, Forex Factory and Nasdaq economic-calendar fallback.
- Added a no-network `/data-sources` runtime inventory. It reports key presence and adapter status without returning key values.
- Added a public `/data-sources` register covering delay, status, access and non-claims.
- Added the read-only MCP stdio server and `npm run mcp:tradingbible`.
- Added read-only readiness scripts:
  - `npm run verify:email-dns`
  - `npm run verify:payments`
  - `npm run verify:server-readiness`
  - `npm run audit:auth-terminal`
- Added `docs/marketlab-data-sources.md`, `docs/security/MONARX-READINESS.md`, `docs/security/EMAIL-AUTHENTICATION-READINESS.md`, and `docs/financial/PAYMENT-ACTIVATION-READINESS.md`.

## 2. Local verification results

### Web tests and static checks

| Check | Result |
|---|---|
| `npm test` in `apps/web` | **16 files, 82 tests passed** |
| API `npx eslint . --quiet` | passed |
| Web targeted ESLint (MarketLab, data sources) | passed |
| `npm run lint` | passed |
| `npm run verify` | Academy 17 paths / 76 courses / 347 lessons; public routes 88 / sitemap 82 / llms 82; release guards passed; security audit 1,591 files |
| `npm run build` | passed; 3,098 modules transformed |
| Public audit | **82 routes × 2 themes passed** |

The public audit report is `.tmp/public-audit-2026-12-06T02-18-53-707Z.json`. It recorded 635 non-fatal console errors caused by local audit request bursts hitting API rate limits (`429` on `/ads`, `/admin/content-copy`, `/investor/public/overview`, etc.). There were no content, heading, canonical, overflow or contrast failures. The 429s are a local audit artefact, not evidence of a production outage.

### API probes (local foreground, `PORT=3099`)

| Endpoint | Result |
|---|---|
| `/health` | `{"status":"ok"}` |
| `/data-sources` | 17 providers; 9 keyless; 11 wired; 9 configured; 6 expansion |
| `/screener?type=stocks` | 3,000 rows; source Nasdaq; delayed |
| `/screener?type=etfs` | 2,500 rows (earlier run); source Nasdaq; delayed |
| `/screener?type=crypto` | 250 rows; source Binance; market caps merged from CoinGecko |
| `/screener?type=dex` | 202 priced, liquidity-filtered rows; source DexScreener |
| `/screener?type=bonds` | 17 rows; source Yahoo quotes |
| `/market-calendar?type=earnings&date=2026-12-04` | 9 rows; Nasdaq |
| `/market-calendar?type=dividends&date=2026-12-04` | 41 rows; Nasdaq |
| `/market-calendar?type=ipos&month=2026-12` | 1 row; Nasdaq |
| `/economic-calendar` | 286 events; source `nasdaq`, labelled fallback, because Forex Factory returned HTTP 429 with `Retry-After: 241` |
| `/yield-curve` | 14 curve points; 260 history points; source US Treasury |
| `/options?symbol=AAPL` | 8 expiries, 486 rows; source Nasdaq |
| `/options?symbol=SPY` | 8 expiries, 1,200 rows; source `yahoo-options` fallback |
| `/news-flow?category=markets` | 80 items; sources Nasdaq + Yahoo Finance |
| `/news-flow?category=tech` | 76 items; sources Yahoo Finance + Nasdaq |
| `/macro-map` | 38 countries; source World Bank |
| `/quotes?symbols=AAPL,SPX,EURUSD,BTCUSD` | AAPL 345.87, SPX 7297.07, EURUSD 1.083, BTCUSD 43643.61; source labels preserved |

### MCP smoke test

The server was spawned over stdio against the local API:

- `initialize` returned protocol `2024-11-05` and server `tradingbible-marketlab`.
- `tools/list` returned 8 tools: `get_quote`, `get_candles`, `screen_market`, `get_news`, `get_calendar`, `get_yield_curve`, `get_options`, `get_macro`.
- `get_quote` returned AAPL and BTCUSD.
- `screen_market` with `limit=3` returned `returned=3` of `total=250`.
- `get_options` with `limit=2` returned `returned=2` of `total=486`.
- `get_macro` returned 38 countries.
- Exit code 0.

### Production deployment (6 December 2026 UTC)

- Pre-deploy backups:
  - `/var/www/tradingbible/backups/web-dist.20261206T024016Z.tgz` (9.8 MB)
  - `/var/www/tradingbible/backups/api-src.20261206T024016Z.tgz` (364 KB)
  - `/var/www/tradingbible/backups/web-dist-precontrast.20261206T024429Z.tgz` before the contrast correction.
- Deployed `dist/apps/web/` by rsync with `--delete`; deployed `apps/api/src/` by rsync without delete; restarted `tradingbible-api` with `pm2 restart --update-env`.
- PM2 remained `online`; restart count 265; `/health` returned `200 {"status":"ok"}`; no recent error-log entries.
- Production SPA served `assets/index-C5AUdq4K.js` and `assets/index-DrgK6whc.css` after the contrast correction.
- Public API smoke tests:
  - `/api/data-sources` and `/hcgi/api/data-sources` returned 200 with 17 providers (9 keyless, 11 wired, 9 configured, 6 expansion).
  - `/api/screener?type=crypto` returned 250 Binance rows.
  - `/api/options?symbol=AAPL` returned 486 Nasdaq rows.
  - `/api/economic-calendar` returned 106 Forex Factory events from the production IP.
  - `/api/news-flow?category=markets` returned 80 items with both source labels.
  - `/api/yield-curve` and `/api/macro-map` returned 200; macro had 38 countries.
- `/markets`, `/markets/screener`, `/markets/options`, `/pine`, `/mcp` and `/data-sources` returned 200.
- The MCP server was smoke-tested against its default production base: 8 tools listed, `screen_market` returned 2 of 250 crypto rows, and `get_macro` returned 38 countries.
- A Playwright probe rendered 150 screener rows, 21 visible option rows (from the 486-row chain), the calendar, and the runtime data-source cards with no page errors. The runtime cards reported 9 `WIRED · CONFIGURED` providers and 2 `WIRED · KEY MISSING` providers.
- The first production audit found one light-mode contrast failure on the options table header (`4.33:1`). The shared `Th` component now uses `--ex-text-2`; the rebuilt SPA passed the 12-route targeted audit and then the **full 82-route × 2-theme production audit**. The full audit report is `.tmp/public-audit-2026-12-06T02-46-33-402Z.json`; 486 non-fatal console entries were local/API `429`s from the audit burst.

## 3. Fallback-specific evidence

### CNBC quote fallback

`apps/api/src/utils/cnbc.js` was exercised directly for symbols including:

`AAPL`, `SPY`, `SPX`, `.DJI`, `NDX`, `RUT`, `VIX`, `EUR=`, `GBP=`, `JPY=`, `BTC=`, `@CL.1`, `@GC.1`, `@SI.1`, `@NG.1`, `@HG.1`, `@LCO.1`.

`@ES.1` and `@NQ.1` returned no data and are not claimed. Yahoo remains the primary quote path; CNBC is used only when Yahoo is throttled or lacks the symbol.

### Yahoo options fallback

The direct fallback test obtained a Yahoo cookie and crumb and returned:

- AAPL: 8 expiries, 462 rows, underlying 345.87, about 2.5 seconds.

The `/options?symbol=SPY` route later returned 1,200 rows from `yahoo-options`, confirming the route path, not only the utility.

### Economic calendar fallback

Forex Factory returned Cloudflare `429` with `retry-after: 241`. The route now:

1. caches a successful weekly feed for 15 minutes;
2. returns a stale cache labelled `forexfactory-cache` if one exists;
3. otherwise fetches the public Nasdaq daily calendar for the next seven UTC days;
4. labels the result `source: nasdaq`, `delayed: true`, `impactEstimated: true` and preserves the upstream failure reason;
5. returns an empty labelled state if both providers fail.

Nasdaq does not publish an impact rating. The fallback marks major macro releases high and everything else medium, and the response says the impact was estimated.

## 4. External readiness checks

### Email DNS (`npm run verify:email-dns`)

Live findings for `tradingbible.app`:

- MX: `mx1.hostinger.com` (5), `mx2.hostinger.com` (10).
- SPF: includes Hostinger and ends in `~all`.
- DMARC: `v=DMARC1; p=none`, no `rua`.
- DKIM: no public key found under 20 common selectors.
- No Cloudflare/DNS API credentials were found for automated remediation.

This is not a claim that mail is broken. It is evidence that DMARC is monitor-only and DKIM was not discoverable. The exact remediation and verification sequence is in `docs/security/EMAIL-AUTHENTICATION-READINESS.md`.

### Stripe payments (`npm run verify:payments`)

Read-only live-mode findings:

- charges enabled;
- payouts enabled;
- `card_payments: active`;
- `transfers: active`;
- business type: company;
- `buy.stripe.com` and `checkout.stripe.com` payment-method domains report Apple Pay and Google Pay active;
- `tradingbible.app` is not registered as a Stripe payment-method domain;
- missing price env names: `STRIPE_PRICE_PREMIUM_ANNUAL`, `STRIPE_PRICE_ACADEMY_FAMILY`, `STRIPE_PRICE_ACADEMY_PRO`, `STRIPE_PRICE_ACADEMY_TEAM`, `STRIPE_PRICE_TEAMS`.

The app uses Stripe-hosted Checkout with automatic payment methods. A live charge, webhook delivery and refund were **not** performed. Mastercard **issuance** is not live; card acceptance via Stripe is a different programme. See `docs/financial/PAYMENT-ACTIVATION-READINESS.md`.

### Monarx

- Prior read-only host check: Ubuntu 26.10, kernel 7.3.0-9-generic, no Monarx service/process/package.
- No vendor account, installer or agent credential was available.
- Monarx Protect is a PHP RASP extension; this application has no PHP runtime.
- The agent-only package may still scan the host, but the vendor must confirm Ubuntu 26.10 (non-LTS) and Node-host support.
- No installation or restart was performed. See `docs/security/MONARX-READINESS.md`.

### Authenticated terminal

`scripts/audit-auth-terminal.mjs` is ready. It needs a real member email, a fresh email OTP, and optionally a TOTP secret. It was **not run** because no real member credential was available. It now creates `.tmp` before writing a screenshot.

## 5. What is still not proven

- A live Stripe purchase, webhook or refund.
- Exchange-grade real-time prices, consolidated depth or exchange-reported Greeks.
- Global real-time coverage beyond the keyless providers.
- DKIM alignment, DMARC enforcement and public signup approval.
- A real-member authenticated terminal pass.
- Monarx installation or vendor support confirmation.
- Mastercard card issuance.

## 6. Reproduction commands

```bash
cd apps/web && npm test
cd apps/api && npx eslint . --quiet
cd apps/web && npx eslint src/pages/DataSourcesPage.jsx src/pages/MarketsPage.jsx src/lib/dataSources.js src/components/market-lab src/pages/market-lab --max-warnings=0
cd /Users/malibagt/TradingBible-edit && npm run lint
npm run verify
npm run build
npm run verify:email-dns
npm run verify:payments
npm run verify:server-readiness
```

For the local public audit, start the API on `3099` with a foreground/attached process and the web dev server with `API_PROXY_TARGET=http://127.0.0.1:3099`, then:

```bash
npm run audit:public
```

## 7. Evidence handling

No API key, Stripe secret, Monarx credential, Supabase service key, mailbox password or OTP is included in this record. The Stripe check prints only capability booleans and domain status, not account identifiers. The DNS check prints public DNS records only.
