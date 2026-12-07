# API Reference

Base URL: `https://tradingbible.app/api` (local: `http://localhost:3001`).

All responses are JSON. Non-2xx responses use `{ "error": "..." }`.

## Market Data

### `GET /market-data`

Ticker/state for the configured market. Query: `symbols` (comma-separated, optional), `interval`. Returns quotes with source attribution (`binance | yahoo | cnbc | alphavantage | finnhub | close | unavailable`).

### `GET /quotes?symbols=BTCUSD,ETHUSD,AAPL`

Quotes for up to 120 symbols. Crypto is batched from Binance 24h stats when reachable; US equities try Finnhub when keyed; everything else resolves through Yahoo and Alpha Vantage. Unresolved symbols return `price: null` and `source: "unavailable"`; no synthetic quote is generated. Symbol names are canonicalized (`BTCUSDT → BTCUSD`, `PAXGUSDT → XAUUSD`).

Response shape:

```json
{ "quotes": [{ "symbol": "BTCUSD", "price": 61234.5, "changePercent": 1.23, "high": 0, "low": 0, "volume": 0, "source": "binance", "live": true, "delayed": false }], "delayed": false }
```

### `GET /candles?symbol=BTCUSD&interval=1h&limit=150`

OHLCV candles. `interval` ∈ `1m,5m,15m,30m,1h,4h,1d,1w,1M`. Yahoo first, Binance klines for crypto when needed, then Alpha Vantage. If none returns data, the response is `source: "unavailable"` with an empty `candles` array; no synthetic series is generated.

```json
{ "symbol": "BTCUSD", "interval": "1h", "source": "binance", "candles": [{ "time": 1723000000000, "open": 1, "high": 1, "low": 1, "close": 1, "volume": 1 }] }
```

### `GET /intraday|/daily|/weekly|/monthly?symbol=&interval=&limit=`

Timeframe series (default intervals `5m/1d/1w/1M`). Same provider waterfall as `/candles`, including the explicit unavailable/empty state.

### `GET /indicator?symbol=&interval=&indicator=rsi&period=14&limit=150`

Indicator signals. Supported indicators: RSI, MACD, Bollinger Bands, EMA, SMA, ATR, Stochastic, CCI, OBV, VWAP, Williams %R, ROC, ADX, Momentum.

### `GET /heatmap?symbols=...`

Market heatmap data (sectors/assets with change values).

### `GET /economic-calendar`

Economic events calendar.

## Auth

### `POST /auth/send-email`

**Supabase Send-Email webhook endpoint** — receives signed events (`webhook-id`, `webhook-timestamp`, `webhook-signature`) and emails brand-styled confirmation/magic-link/recovery/invite mail via SMTP. Verifies with `SEND_EMAIL_HOOK_SECRET`; returns `401` on bad signature. **Not for public use.**

## Wallet (self-custody tracking)

TradingBible never holds funds — these endpoints manage the user's registered
public addresses and read live balances from the blockchain (keyless).

### `GET /wallet`
Requires `Authorization: Bearer <session token>`. Returns tracked wallets with
live balances and USD values:

```json
{ "wallets": [{ "id": "...", "network": "bitcoin", "address": "bc1...", "currency": "BTC", "ok": true, "amount": 0.5, "usdValue": 31000 }], "totalUsd": 31000 }
```

Supported networks: `bitcoin`, `ethereum`, `usdc-ethereum`, `usdt-ethereum`, `usdc-base`, `usdc-polygon`, `solana`.

### `POST /wallet`
Body: `{ "network": "bitcoin", "address": "bc1...", "label": "Savings" }`. Validates network + address format. Max 20 trackers per user.

### `DELETE /wallet/:id`
Removes a tracked address (owner-scoped).

## Billing (Paddle)

### `POST /paddle/webhook`

Paddle subscription webhooks (transaction completed, subscription updated, etc.). Applies plan changes and records `billing_events`.

### `POST /paddle/portal`

Generates a Paddle customer portal session for the signed-in user.

## Affiliate

### `POST /affiliate/register`
Registers a user as an affiliate (requires auth).

### `GET /affiliate/summary`
Affiliate stats: code, signups, pending payouts, earnings.

### `GET /affiliate/signup?code=...`
Public landing lookup for a signup link.

## Community / Content

### `GET /ads`
TV broadcast feed — returns `{ settings, ads: [...] }` for TradingBible TV (no auth).

### `POST /ads/:id/view` · `POST /ads/:id/click`
Ad engagement counters (no auth).

### `GET /admin/*` (see `routes/admin.js`)
Admin portal endpoints — require an authenticated user with role `admin` (JWT via `Authorization: Bearer <token>`).

### `/admin/fundraising-documents`
Admin-only confidential fundraising packet. No public projection. List,
DOCX/PDF download, packet ZIP, workflow, DocuSign send/submit/sync and approval
routes live in `routes/admin-fundraising.js`. Envelope creation and sending
return `409 fundraising_execution_disabled` unless
`FUNDRAISING_EXECUTION_ENABLED=true`.

### `/admin/communications`
Admin-only branded communication registry. List, preview and
single-recipient test-send routes live in `routes/admin-communications.js`.
The test-send path delivers only to the signed-in administrator. It is not a
bulk sender and does not expose a member or investor audience list.

## Security

### `POST /security/csp-report`
CSP violation report collector.

## Errors

- `400` invalid parameters
- `401` missing/invalid auth or webhook signature
- `403` forbidden (non-admin on admin routes)
- `422` validation failure (e.g. bad `interval`)
- `500` internal error

Rate limiting applies globally (express-rate-limit).