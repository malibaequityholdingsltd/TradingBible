# MarketLab data sources, coverage and budget

**Status:** implemented free/keyless stack; optional keyed and licensed providers are documented, not purchased.  
**Last reviewed:** 5 December 2026 (UTC).  
**Rule:** a source is named, delayed data is labelled, and a missing feed is an empty state — never an invented price.

## 1. What is wired now

| Area | Provider(s) | Key | Latency / limit | Implementation |
|---|---|---|---|---|
| US stocks and ETFs | Nasdaq public screener; Yahoo/CNBC quote fallback | None | Delayed / provider-dependent | `apps/api/src/routes/screener.js`, `utils/yahoo.js`, `utils/cnbc.js` |
| Crypto CEX | Binance public ticker; CoinGecko fallback | None | Live exchange ticker; CoinGecko 1–5 min | `screener.js` |
| Crypto market cap | CoinGecko markets | Optional demo key | Free tier rate-limited | `screener.js` |
| DEX pairs | DexScreener | None | Live public pair data | `screener.js` |
| Bond ETFs | Yahoo quote fallback | None | Provider-dependent | `screener.js` |
| Economic calendar | Forex Factory weekly public feed; Nasdaq daily calendar fallback | None | Weekly feed, cached; daily fallback | `apps/api/src/routes/economic-calendar.js` |
| Earnings / dividends / IPOs | Nasdaq public calendars | None | Delayed | `apps/api/src/routes/market-calendar.js` |
| Options chain | Nasdaq delayed chain; Yahoo chain fallback (cookie + crumb) | None | Delayed; nearest 8 expiries on fallback | `apps/api/src/routes/options.js` |
| Yield curve | US Treasury daily par yields | None | Daily | `apps/api/src/routes/yield-curve.js` |
| Macro map | World Bank Open Data | None | Annual observations | `apps/api/src/routes/macro-map.js` |
| Headlines | Yahoo Finance RSS + Nasdaq category RSS | None | Provider-dependent | `apps/api/src/routes/news-flow.js` |
| Runtime inventory | Provider manifest + key presence | None | Static + environment flags | `apps/api/src/routes/data-sources.js`, `/data-sources` |

The `/data-sources` page reads the server manifest. It reports whether a key is present and whether an adapter is wired. It never returns a key value and does not treat a configured key as a licence.

## 2. Free-source limits and terms

- **Nasdaq public endpoints** are delayed, undocumented and can change without notice. They are used for broad US coverage, not exchange-grade execution data.
- **Yahoo public endpoints** are best-effort and provider-dependent. The quote/options implementation preserves a source label and does not relabel Yahoo as an exchange feed.
- **CNBC quote cache** is a second quote source for stocks, indices, FX, crypto and main futures. It is a fallback, not a licence.
- **Binance public API** can be geo-blocked or rate-limited. The screener rotates hosts and falls through to CoinGecko rather than inventing rows.
- **CoinGecko free API** is rate-limited. A demo key raises the limit; confirm current attribution/branding requirements before commercial launch.
- **DexScreener** is live public pair data, not a centralised exchange quote. Self-pairs and zero-liquidity rows are filtered.
- **US Treasury** data is official and daily, not a live executable bond quote.
- **World Bank** data is annual and CC BY 4.0; the UI shows the year per indicator.
- **Forex Factory** is a public weekly calendar feed. It rate-limits aggressively; the route caches a successful week for 15 minutes, returns a stale cache with a label, and falls back to the public Nasdaq daily economic calendar. Nasdaq does not publish an impact rating, so the fallback marks major macro releases high and everything else medium and labels the impact as estimated. Commercial use and redistribution terms for both feeds must be reviewed before relying on them for a paid product.
- **Yahoo options fallback** needs a short-lived cookie plus crumb and one request per expiration date. It is capped at eight expiries and cached. It is not a substitute for an exchange options feed.
- **Cboe public delayed JSON** is deliberately not used: `cdn.cboe.com` redirects and returns a Cloudflare 403, and Cboe's documentation/terms prohibit automated extraction.
- **Stooq** quote endpoint returned 404 and the historical endpoint returned a JavaScript challenge; not used.
- **IMF DataMapper** returned Access Denied; not used.
- **CoinDesk data API** requires a key; not used.
- **goldprice.org** returned Forbidden; not used.
- **Google News RSS** was rejected because its terms are personal/non-commercial; not used.

## 3. Optional keyed providers

These adapters are either wired or reserved. A key alone does not grant exchange display, redistribution or derived-data rights.

| Provider | Published entry point (verify before purchase) | Best use | Status in app |
|---|---|---|---|
| Finnhub | Free tier; stock plans around $49.99–$199.99/mo | US stock quotes, news, fundamentals | **Wired** for a bounded US stock list when `FINNHUB_API_KEY` is set |
| Alpha Vantage | Free tier is very small (25 requests/day); premium plans available | Backup FX/equity series | **Wired** as a cached fallback when `ALPHA_VANTAGE_API_KEY` is set |
| Polygon.io | Free: 15-min delayed, 5 req/min; Starter $29/mo; Developer $79/mo; Advanced $199/mo for real-time | US equities, options, reference data | Expansion slot; `POLYGON_API_KEY` detected but not wired |
| Twelve Data | Free: 800 credits/day; Grow $79/mo; Pro $229/mo; Ultra $999/mo | Global equities, FX, crypto, indicators | Expansion slot; `TWELVE_DATA_API_KEY` detected but not wired |
| Financial Modeling Prep | Free: 250 calls/day; Starter $29/mo; Premium $69/mo; Ultimate $139/mo | Fundamentals, calendars, quotes | Expansion slot; `FMP_API_KEY` detected but not wired |
| EODHD | Free tier; All World $19.99/mo; EOD+Intraday $29.99/mo; Fundamentals $59.99/mo; All-in-One $99.99/mo | Global EOD history and fundamentals | Expansion slot; `EODHD_API_KEY` detected but not wired |
| Trading Economics | Quote required | Licensed global macro calendar | Expansion slot; `TRADING_ECONOMICS_API_KEY` detected but not wired |
| Cboe LiveVol | Quote required | Exchange-grade options, Greeks and volatility | Expansion slot; `CBOE_LIVEVOL_API_KEY` detected but not wired |
| LSEG / ICE / exchange direct | Enterprise contract | Global real-time and redistribution | Not integrated; legal/procurement first |

Prices above are vendor-published figures seen during December 2026 research. They are not commitments, may change, and exclude taxes, exchange fees, redistribution fees and enterprise minimums. No provider has been purchased or contacted.

## 4. Budget scenarios

These are planning options, not recommendations to spend.

### $0 — current launch posture

- Keep the keyless stack.
- Label delayed/best-effort data on every surface.
- Accept gaps: no consolidated tape, no exchange-reported Greeks, no guaranteed real-time, limited global fundamentals.
- Use `/data-sources` to show exactly what is live.
- Best for pre-launch research, education and delayed analytics.

### ~$30–$100/month — one self-serve provider

- Add **one** of FMP Starter, Polygon Starter/Developer or EODHD All World.
- Improves fundamentals, calendars or end-of-day history.
- Still not a redistribution licence and not real-time at the lower tiers.
- Requires an adapter, source label, rate-limit handling and tests before it appears as wired.

### ~$200–$500/month — real-time US + fundamentals

- Polygon Advanced plus FMP or EODHD.
- Covers more real-time US equities/options and deeper fundamentals.
- Options exchange fees, delayed-vs-real-time entitlements and display rights still need review.
- Does not solve global exchange licensing.

### Enterprise — licensed global data

- Cboe LiveVol, LSEG, ICE, exchange direct or a consolidated vendor.
- Needed for exchange-grade options/Greeks, global real-time and redistribution.
- Requires legal review, exchange agreements, entitlement tracking, usage reporting and likely minimum commitments.
- This is the only route to claiming exchange-grade real-time or redistribution.

## 5. Adapter contract

Any new provider must implement all of the following before it is marked `wired`:

1. **Server-side key only.** Never expose a provider secret to the browser.
2. **Source and delay label.** Return `source`, `delayed`, `asOf` and a human-readable provider name.
3. **Timeout and cache.** Bounded request time, bounded response, explicit cache TTL.
4. **Fallback order.** A fallback keeps its own label; a failure does not become a synthetic price.
5. **Bounded payload.** Screeners and options limit rows; MCP responses stay small.
6. **No write actions.** Market data adapters are read-only.
7. **Terms review.** Confirm display, redistribution, derived-data and attribution rights.
8. **Failure test.** Prove that a 401/403/429/timeout produces an unavailable state, not fabricated data.
9. **Runtime inventory.** Add the provider to `apps/api/src/routes/data-sources.js` with `wired`, `tier`, `envKeys`, `delay` and `docs`.
10. **Regression test.** Add a unit or route test for symbol mapping, parsing and the failure state.

## 6. What is still blocked

- Exchange-grade real-time prices, consolidated depth and exchange-reported Greeks require a licensed feed.
- Mastercard/Apple Pay are payments, not market data. The Stripe read-only check shows the live account has charges/payouts enabled and card payments active; Stripe-hosted Checkout domains report Apple Pay active. A custom-domain Stripe.js/Payment Element deployment would still need domain registration/verification. See `npm run verify:payments`.
- Monarx is a hosting-level agent requiring root, a vendor credential and written support confirmation for this host. See `docs/security/MONARX-READINESS.md`.
- Public signup remains a product/email-readiness decision. See `npm run verify:email-dns` and `docs/blocked-items.md`.
- Real-member terminal acceptance needs an authorised member email and a fresh code. See `npm run audit:auth-terminal`.

## 7. Verification commands

```bash
# API route checks (start the API first)
curl -sS 'http://127.0.0.1:3099/data-sources'
curl -sS 'http://127.0.0.1:3099/screener?type=crypto'
curl -sS 'http://127.0.0.1:3099/news-flow?category=markets'
curl -sS 'http://127.0.0.1:3099/options?symbol=AAPL'

# Readiness
npm run verify:email-dns
npm run verify:payments
npm run verify:server-readiness

# Authenticated terminal (requires a real member and fresh code)
TB_TEST_EMAIL=... TB_TEST_OTP=... npm run audit:auth-terminal
```

## 8. References

- Nasdaq: <https://www.nasdaq.com/market-activity>
- Yahoo Finance: <https://finance.yahoo.com>
- CNBC quotes: <https://www.cnbc.com/quotes/>
- Binance API: <https://developers.binance.com/docs/binance-spot-api-docs>
- CoinGecko API: <https://docs.coingecko.com/>
- DexScreener API: <https://docs.dexscreener.com/api/reference>
- US Treasury rates: <https://home.treasury.gov/resource-center/data-chart-center/interest-rates>
- World Bank API: <https://datahelpdesk.worldbank.org/knowledgebase/articles/889392>
- Polygon: <https://polygon.io/docs>
- Twelve Data: <https://twelvedata.com/docs>
- FMP: <https://site.financialmodelingprep.com/developer/docs>
- EODHD: <https://eodhd.com/financial-apis/>
- Cboe market statistics: <https://www.cboe.com/us/options/market_statistics/>
