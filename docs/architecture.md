# Architecture

## Overview

TradingBible is a monorepo with two independent workspaces and a managed Postgres backend:

```
Browser  ──▶ tradingbible.app (nginx: static SPA)
                │
                └─ /api/* ──▶ Express API (pm2, :3001)
                                  │
                                  ├─▶ Binance (crypto quotes/klines)
                                  ├─▶ Alpha Vantage (stock/forex/indices, cached)
                                  ├─▶ Finnhub (US equity quotes)
                                  ├─▶ Paddle (billing webhooks)
                                  └─▶ Supabase (Postgres REST + auth)
```

## Apps

### `apps/web` — React SPA

- Vite + React 18, Tailwind CSS. Routes in `src/App.jsx`.
- **Auth model:** logged-out → `/login`; subscribed (`pro|elite|professional`) → `/app/*`; admins → `/admin` portal; company accounts → `/company`.
- **Data access:** `src/lib/pocketbaseClient.js` is a **Supabase compatibility shim** — pages call `pb.collection(...)` which maps to Supabase REST with RLS. There is no PocketBase anywhere in production.
- **i18n:** 7 languages (en, fr, es, pt, de, ar, zh, hi) in `src/lib/i18n.jsx`.

### `apps/api` — Express API (ESM)

- Boots from `src/main.js`, mounts routes via `src/routes/index.js` (see [API Reference](api.md)).
- Environment loaded with `node --env-file=.env`.
- **Market data chain (provider waterfall):** Yahoo reference data first, Binance klines for crypto when needed, then Alpha Vantage when keyed. Heatmaps use batched Yahoo spark data and a CoinGecko aggregate crypto fallback. If every provider misses, the response is an explicit unavailable/empty state. There is no deterministic synthetic fallback: a chart may be empty, but it never shows an invented price. Free tiers are rate-limited (Alpha Vantage 25 req/day, cached in `src/utils/alphaVantage.js`).
  - `BTCUSDT`-style symbols are canonicalized to `BTCUSD` before classification (`binanceSymbolFor` in `routes/candles.js`).
- **AI:** `/integrated-ai/*` proxies an AI backend (Chat), optional x402 paywall (Circle), with a DeepSeek/OpenAI-compatible fallback provider.

## Database & Auth (Supabase)

- Schema + RLS policies live in `supabase/migrations/` (single project: `yxuzrishocchfbofqazt`).
- Auth emails are sent through a **Send Email webhook**: Supabase fires a signed event to `POST /api/auth/send-email`; the API verifies the `v1,whsec_…` signature (standardwebhooks) and sends brand-styled emails via SMTP (Hostinger). See `routes/auth-send-email.js`.
- The API talks to Postgres via service-role REST (`src/utils/supabaseClient.js`), RLS protects the data from the browser.

## Background Services (production VPS)

- **PM2** runs `tradingbible-api` (node `--env-file=.env`).
- **Nginx** serves the SPA build from `dist/apps/web/` and proxies `/api/` → `http://127.0.0.1:3001/`.
- **certbot.timer** auto-renews the Let's Encrypt certificate.
- No PocketBase, no Docker — plain VPS. See [Deployment](deployment.md).

## Holdings blueprint alignment

- Canonical strategy: [holdings-master-blueprint.md](holdings-master-blueprint.md) (TB requested, TBC distinct, Inc. ≠ licensed broker).
- MT5 broker path (proposed): institutional broker-side rights + `MT_BRIDGE_URL=https://mt-bridge.tradingbible.app` gateway (`POST /v1/accounts`, `GET /v1/positions`, `POST /v1/orders`, `GET /v1/orders/{id}`, `GET /v1/history`, `GET /v1/stream`, `GET /v1/health`). Hostinger Ubuntu 24.04 = dev gateway only.
- Terminal direction: proprietary Terminal Pro + future Chart SDK (`Charts by TradingBible`) as a licensable asset; durable workspace storage — logout must not erase trades or saved analysis.

## Deployment

See [docs/deployment.md](deployment.md) for the VPS runbook and `deploy/` scripts.