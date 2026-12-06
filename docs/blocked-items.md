# Blocked and Non-Working Inventory

**Status:** 6 December 2026 (UTC) — MarketLab data stack and external-readiness checks completed; SPA and API deployed and smoke-tested
**Operator:** TradingBible Holdings. Inc. (filed name) · intended commercial form: TradingBible Holdings, Inc.  
**Scope:** web app, API, billing, cards, fund, fundraising packet, company communications, legal/corporate records and production validation.

This is the honest readiness list. It separates work that is complete from work that is blocked by an external provider, a legal/professional review or a product decision. No blocked item is presented in the product as live, funded, issued, registered or approved.

## Status key

| Status | Meaning |
|---|---|
| **Fixed** | Implemented and verified in this pass. |
| **Blocked — external** | Cannot be completed without a provider, credential, authorization or professional review. |
| **Decision needed** | The product behaviour is not defined; no code should guess. |
| **Intentionally unavailable** | The UI is deliberately truthful and must stay unavailable until the underlying service exists. |

## 1. Fixed in this pass

| Item | What changed | Verification |
|---|---|---|
| Company name | Legal and financial copy uses the filed name **TradingBible Holdings. Inc.**; the comma form **TradingBible Holdings, Inc.** is identified as the intended commercial name, with a certificate of correction pending. The comma form is not presented as the filed name. | Certificate and certified copy reviewed; source and built-bundle scans completed. |
| Corporate formation record | Verified Delaware file no. **10821679**, formed **28 October 2026**, good standing **3 November 2026**, registered agent Northwest Registered Agent Service, Inc., 5,000 authorized shares at $0.0001 par. | Certified copy, good-standing certificate and initial resolutions reviewed; hashes recorded. |
| TV widget bounds | The launcher, mini panel and expanded panel now use the painted sidebar, topbar/mobile-bar and bottom navigation edges. Drag, keyboard movement, SI shift and phone layout clamp to those edges. | Playwright at 1440×900, 1024×768 and 390×844; desktop expanded panel sat at sidebar/topbar lines and above the bottom edge; phone panel sat above the dock. |
| Academy coverage | Expanded to **17 paths · 76 courses · 347 lessons**, including derivatives, macro, quant, fund management, market mechanics and institutional FX. | `npm run verify:academy` passes; web/API catalogs both import at 17/76/347; `academySchools.test.js` passes. |
| Fund surface | Public `/fund` surface for **TradingBible Capital** explicitly says *in formation*, with no vehicle, AUM, track record or offering. | Public page copy and route checks pass. |
| Card previews | Realistic virtual/physical card designs with a chip, contactless mark, masked placeholder PAN, `CARDHOLDER NAME`, `MM/YY`, `Not issued` and `Preview only`. No PAN, expiry, CVV, balance, issuer/network claim or activation state is generated. | Playwright found two previews at the ISO/IEC 7810 ID-1 ratio (`1.586`) and no long digit sequences. |
| Footer company sentence | Removed the doubled full stop after `TradingBible Holdings, Inc.` | Local page text check. |
| Stripe sandbox payment matrix | Exact `/stripe/checkout-session` and `/wallet/deposit` routes created sessions for every current product with the expected mode and amount. Test-mode payments were then completed for Premium monthly ($19.99), Premium annual ($199), Platform Teams monthly ($199), Academy individual ($150), Academy Pro ($199), Academy Family ($299), Academy Teams ($499) and a $25 wallet deposit. | All sessions and payments were `livemode: false`; subscriptions were cancelled after payment; one wrong Teams $19.99 test price was refunded. Hosted Checkout UI and webhook delivery remain unverified. |
| Lithic sandbox connectivity | A sandbox-only Lithic client and authenticated `/wallet/cards/*` routes can create and close a virtual sandbox card. PAN/CVV are never stored or returned; production issuance is hard-disabled. | Sandbox key validated; route test returned `201` for create and `200` for close; the Lithic card ended in `CLOSED`. |
| Release controls | PWA, DocuSign, TBC, exam-bank, translation and curated-path guards remain intact. | `npm run verify:release` passes. |
| Lint/build/tests | Web/API lint, production build and unit tests pass after the changes. | `npm run lint`, `npm run build`, web tests (9 files / 49 tests). |
| Confidential fundraising packet | 20 branded final-form DOCX/PDF documents covering the readiness memo, board resolutions, officer certificate, SAFE, investor certificates, Form D worksheet, Reg CF readiness and reporting. Admin-only, no public page, no solicitation. | Builder generated all 20 files plus manifest; every one of the 232 DocuSign anchors appears exactly once in its PDF; packet ZIP route tested. |
| Fundraising DocuSign controls | Custom text and checkbox tabs for investor questionnaires; unique per-document anchors; separate execution register; execution locked behind `FUNDRAISING_EXECUTION_ENABLED=true`. | Module import, route registration, anchor uniqueness and gate checks pass. |
| Company communications registry | 45 branded email/SMS/in-app templates across seven categories, each with a distinct layout, light/dark mode support, absolute logo URL, hidden preheader, marketing footer and compliance labels. | Registry renders 45 templates; all seven category layouts render in auto, light and dark modes; Markdown pack exports. |
| Admin communications console | Admin-only list, preview and single-recipient test-send. No bulk sender or audience list. | Route and UI wired; test sends are limited to the signed-in administrator. |

### 1.1 Fixed 12 November 2026 — public claims and access control

| Item | What changed | Verification |
|---|---|---|
| Public broker claims | Public copy now limits live read-only API sync to Binance, Bybit and OKX. Other providers appear only when their adapter is live and tested. | Served bundle check and live route check; see `docs/security/evidence/2026-11-12-public-claims-and-access-control.md`. |
| Broker UI dead ends | Unsupported providers remain visible but show “Adapter not live yet” and cannot open a connect flow. | `LIVE_BROKER_ADAPTERS` guard in `apps/web/src/pages/ExtraPages.jsx`; lint and served-bundle check passed. |
| Funded-evaluation framing | Home and translated hero copy now say `$200K` maximum account and `$400K` scaling ceiling, matching the live catalogue. | Served bundle contains both corrected figures; no “maximum evaluation size” claim remains. |
| Webinar claims | “8 live webinars” claims were replaced with “weekly SI-hosted webinar rooms” and member-area schedule/replay language. | Served bundle check; no “8 live webinars” claim remains. |
| Public security page | RLS is described as the designed tenant boundary and explicitly “being independently verified”; admin MFA and email delivery are described as being completed; broker sync is limited to verified adapters. | Served bundle contains the corrected language; no “verified staff session” or RLS-isolation claim remains. |
| Admin allowlist | API now uses exact addresses plus optional `ADMIN_EMAILS`; the catch-all `@tradingbible.app`/`.net` auto-admin rule was removed. Profile `role = admin` still grants access. | Code review and lint passed; unauthenticated `/api/admin/health` returns `401`. Real admin login acceptance remains pending. |
| Optional admin MFA gate | `ADMIN_MFA_REQUIRED=true` requires Supabase AAL2 with TOTP, passkey/WebAuthn, SSO or MFA. It is documented and off by default. | Code and lint passed. Not enabled in production; enrollment and break-glass testing remain external. |
| Public signup gate | New public signups are hard-gated by `VITE_PUBLIC_SIGNUP_ENABLED=false`. SMTP/email-code delivery was verified end-to-end on 29 November 2026; the gate now remains closed only until a production web build with signup enabled is deployed and Supabase `disable_signup` is flipped. Login and admin invitations are unaffected. | Build-time gate in `apps/web/src/lib/platformSettings.js`; `/signup` shows the paused state and the home CTA no longer opens signup. See `docs/security/evidence/2026-11-29-auth-email-restored.md`. |
| Stale company pricing brief | `docs/company-profile.md` now uses Free + Premium at `$19.99/month` or `$199/year`; the retired three-tier projections were removed instead of being recalculated with invented assumptions. | Text search and review; see the evidence record. |

### 1.2 Fixed 15 November 2026 (UTC) — launch copy, privacy and layout

| Item | What changed | Verification |
|---|---|---|
| Public claim sweep | Removed the remaining third-party quality claims and pre-launch social-proof language from the PWA manifest, document title, English and translated footer/about/landing strings, and API email footer. The landing headline now uses record-first language. | Source and built-bundle scans; web/API lint and production build passed. |
| Public role labels | Removed the unproven `Founder ·` prefix from public leadership labels and updated the internal company profile to record that no employee appointments beyond the statutory officers exist. | Source scan; public pages show only statutory titles or clearly marked hiring priorities. |
| Public assistant privacy | Removed the Secretary’s name from the public SI Coach and investor-assistant prompts; the controlled corporate record remains private and publication still requires consent. | Source and web-bundle scan; the public bundle contains no Secretary name. |
| Careers layout stability | Replaced the async 0-to-71-card jobs section with a stable-height, internally scrollable board and added a stable scrollbar gutter. | Targeted Playwright probe with the 71-job response: CLS 0 at 250, 750, 1500 and 3000 ms. |
| Production IR milestones | Corrected the live `corporate-conversion` milestone, which had described a Delaware LLC conversion. It now records the 28 October 2026 Delaware stock-corporation formation and the filed-name correction. Also changed the live `sec-registration` description from “draft the registration statement” to “prepare the registration statement” so no public roadmap wording implies a draft filing or offering document. | Production Supabase readback returned both corrected descriptions; the public investor overview has 0 draft matches across 12 milestones. |

### 1.3 Verified production deployment — 15 November 2026 (UTC)

| Item | What changed | Verification |
|---|---|---|
| Final build gates | Web/API lint, web unit tests, production build and release/security guards passed after the last source edits. | `npm run lint`; web tests 9 files / 49 tests; `npm run build`; `npm run verify` (Academy 17/76/347, release guards, security audit). The only security-audit warning is the large contract build-info file that is skipped by design. |
| Local public audit | Full public audit across 53 routes, six viewport/theme combinations and 318 page runs. | 0 missing private/pre-IPO/no-offering/no-approved-terms statements, 0 missing status strips, 0 missing topic rails, 0 body horizontal overflow, 0 contrast failures, 0 CLS runs above 0.1, 0 page errors. The 113 console runs were the expected development-server 429s. Eight descendant-overflow flags were intentional horizontal-scroll tables/filter rails; the one real decorative orb on `/login` was fixed and a focused `/login` + `/signup` check at mobile/tablet in dark/light returned no overflow. |
| Production API and SPA | Final redeploy at **09:45 UTC**: synced `apps/api/src/`, `apps/api/sql/`, the production SPA with `--delete`, and all five generated document storage directories (preserving `.execution/` and `*.tmp`); restarted PM2. | `tradingbible-api` online for 6+ minutes after the final restart, restart count stable at 140, error log mtime remains `2026-11-13 04:05:15 UTC`. `https://tradingbible.app/api/health` and `/hcgi/api/health` return `200 {"status":"ok"}`. The SPA `index.html` is the current build (`last-modified Sun, 15 Nov 2026 09:45:25 GMT`), references `index-5rh5GHye.js` / `index-BR8MHAwp.css`, and the manifest description is updated. |
| Production API content | The public investor overview now returns **TradingBible Holdings. Inc.**, the intended comma form, `updated: November 2026`, and the corrected Delaware stock-corporation milestone. TB stock and TBC document endpoints return `200` with the filed name. Public CMS overrides are empty, so no stale copy overrides remain. | Live API readback; `/hcgi/api/admin/content-copy` returned `{"overrides":{}}`; `/hcgi/api/jobs` returned 71 open roles. |
| Public chart terminal | Guest `/terminal` (alias `/chart`) is a full-viewport, read-only seven-desk workspace: Chart, Order Flow, Footprint, Heatmap, Replay, Indicators, and News & Calendar. It uses a fixed `100dvh` shell with a compact command bar, section tabs, chart-first canvas, right watchlist, compact legal footer and mobile watchlist drawer. It includes symbol search, timeframes, six native chart styles, indicators, drawings, compare, snapshot/share and a public watchlist. `/app/terminal-pro` redirects guests to `/terminal` with the symbol query preserved; signed-in members get the same full desk. The terminal command-strip and chart-toolbar logos link to `/terminal`. The free TradingView embed and `TV embed` chart type are removed from public and member terminal surfaces; `attributionLogo` is disabled, so the terminal renders no TradingView logo, link, iframe or “TradingView” text. The required Lightweight Charts NOTICE and TradingView link are published at `/terms#third-party-notices` and linked from the terminal footer as “Notices”; this is the library’s supported attribution path, not hiding an embed’s branding. Order Flow and Footprint need the public Binance book and honestly show the geo-block when unavailable; no synthetic book is fabricated. | Lint, 49 web tests, production build and `npm run verify` passed. SPA-only rsync deploy at **22:05 UTC**; rollback archive `pre-deploy-20261115T220534Z.tar.gz` (11 MB). Production assets `index-C9j8Rd9B.js` / `index-BsmLxdgW.css`. Production 1440×900 and 390×844 checks: 0 page errors, 0 body overflow, 0 iframes, 0 `#tv-attr-logo`, no “TradingView” text; shell and chart fill the viewport; all seven `?view=` desks render; mobile drawer opens/closes; `/terms#third-party-notices` has the notice and link. Chart shows only Candles, Hollow candles, Bars, Line, Area and Baseline. Guest `/app/terminal-pro?symbol=EURUSD` → `/terminal?symbol=EURUSD` and `/chart` → `/terminal`. |
| Document vault and public downloads | All 101 local `.docx` files and 72 `.pdf` files across fundraising, TBC, TB stock, HR and workforce storage were text-extracted. The 5 public TBC summaries and 9 public TB stock documents were also fetched from production and re-scanned. | No `DRAFT`/`draft`/`drafted` labels, banned company/title claims or standalone founder references were found. The public downloads contain no Secretary name. |
| Controlled-document founder wording | 25 generated occurrences of standalone founder wording across the fundraising, TB stock and HR records were corrected. The public TB-03 share-capital instrument now uses “Control and voting structure”; the HR job pack refers to the President; the external company brief and private corporate record use statutory titles only. | Regenerated the three document packs; 101 `.docx` and 72 `.pdf` files re-scanned with zero founder, draft or banned-claim hits. The 14 public downloads were re-fetched from production and are clean; document storage was resynced and PM2 restarted. |
| Legacy job-postings copy | Two old closed postings carried the non-filed name **TradingBible LLC** and unrecorded Founder/Chief Executive/Vice President wording; two open role descriptions also used a founder reference. All four were corrected to statutory or neutral language, and the public board still exposes only the 71 open roles. | Supabase PATCH applied directly; SQL record at `apps/api/sql/2026-11-15-job-postings-corporate-copy-correction.sql`; all 75 job rows re-scanned with zero banned-title/name hits; public `/hcgi/api/jobs` has 71 roles and zero founder/LLC hits. |
| Production public audit | Sixteen key routes at desktop/mobile in dark/light, 64 page runs after the final redeploy. | 0 missing required statements, 0 missing status strips, 0 missing topic rails, 0 body horizontal overflow, 0 decorative overflow, 0 banned claims, 0 CLS runs above 0.1, 0 real page errors, 0 signup-gate failures. Seven console entries were expected production rate-limit 429s from the audit burst; a targeted `/careers` recheck after cooldown returned 71 roles, 0 founder/LLC/banned text, body overflow 0 and CLS 0.0025 mobile / 0.013 desktop. `/signup` shows “Signups are paused”; the public production bundle contains no banned claims and no Secretary name. |
| Rollback | The latest pre-deploy archive is `/root/tradingbible-deploy-backups/pre-deploy-20261115T094555Z.tar.gz` (38 MB); the earlier `pre-deploy-20261115T042953Z.tar.gz` (33 MB) is also retained. | Both archives exist; the latest covers the final SPA and document-storage state. Source changes remain uncommitted and unpushed; deployment was by rsync because production is not a git checkout. |

### 1.4 Fixed 2 December 2026 — fund workspace, public trust layer and all-markets positioning

| Item | What changed | Verification |
|---|---|---|
| Fund workspace depth | The `/hedge-funds/portal` is a real pre-launch construction workspace with 15 sections, not a demo. **Fund build** holds 56 work items across 9 workstreams and 9 live gates, all uncleared. Modules without a fund show `PreLaunchSection` requirements: portfolio, risk, investors, LP portal, capital, research, compliance, documents, reports and team. **Audit trail** records browser-local workspace events with filters, inspect modal and CSV/JSON export. Settings contain blank or `Not set` fields and no seeded terms. | 60 portal page runs (15 sections × desktop/mobile × light/dark): 0 low-contrast, 0 overflow, 0 clipped, 0 errors. Interaction pass verified gate edit + persistence, audit inspect and exports. Empty modules render requirements without fake figures. |
| Local planning persistence | Build rows, settings, notification preferences and audit events persist in browser storage under `tbc-fund-portal-v2:*`. Reset clears the local planning edits and records a reset event. No investor, position, capital-call, research, document, report, team or LP record is seeded. | Reload persistence check: edited build status remained `In progress`; audit log contains only real workspace events; no fake collection exists to reseed. No server record is claimed. |
| Public research standards | New `/methodology` page documents the four data labels (live, delayed, illustrative, proposed), the source hierarchy, coverage status, non-claims and correction rules. Linked from the footer, sitemap and `llms.txt`. | Single H1, 6 H2 sections; desktop/mobile light/dark check: no page errors and no body overflow. |
| All-markets positioning | Board direction is now recorded as **all markets, sequenced by licensing readiness**. The Mastercard blueprint, `/financial` status data, jurisdiction cards and FAQ state that no market is live, the US and Nigeria are active workstreams rather than an exclusive list, and “all markets” is not global availability. | Public `/financial` copy and `/methodology` non-claims reviewed; no market or card programme is described as live. |
| Fund-data honesty | The public `/hedge-funds` page is TradingBible-focused and no longer carries an Andra Markets comparison. It states that the platform is live, the fund is proposed, broker sync is read-only, and no fund vehicle, AUM, track record or investor offering exists. The portal is described as a construction workspace, not a demo. The fund profile remains proposed, with no vehicle, administrator, auditor or prime broker appointed. | Source review; `fundPortalData.test.js` asserts empty investor, LP, audit and live-gate arrays and 4 data-integrity tests. |
| Public audit corrections | Replaced “five markets” with “five traded markets plus digital-asset balances” and explained the distinction on `/about`, the landing page, feature pages and Academy. Confirmed no “Bloomberg-grade” claim, testimonial block or Andra reference remains in source or the built bundle. Broker copy now says read-only permissions read balances, positions and fills and cannot place orders, move funds or modify an account. Added `/privacy`, `/cookies` and `/risk` pages, linked them in the legal index and footer, expanded the sitemap to 19 URLs, and disallowed portal and private routes in `robots.txt`. Added per-route titles and descriptions for public pages. Company copy uses the filed name **TradingBible Holdings. Inc.** with the comma form identified as intended and a correction pending. | `npm run lint`, 56 tests, production build and `npm run verify` pass. 100 Playwright runs (10 public routes and 15 portal sections × desktop/mobile × light/dark): 0 page errors, 0 body overflow, all titles/H1s present, portal `noindex` present. `xmllint` validates the sitemap; built-bundle scan finds no Andra, “Bloomberg-grade” or testimonial text. |
| Production deployment | Backed up the prior build to `/var/www/tradingbible/backups/pre-deploy-20261203T051701Z.tar.gz`, then deployed `dist/apps/web/` by rsync after commit `c6f5706`. Production serves `assets/index-CInmeMUj.js` and `assets/index-BsjJcLj1.css`. | 20 routes returned 200, including `/`, `/hedge-funds`, portal overview/readiness/operations/audit/settings, `/methodology`, `/financial`, `/about`, `/pricing`, `/terms`, `/privacy`, `/cookies`, `/risk`, `/robots.txt`, `/sitemap.xml`, `/api/health`, `/sw.js` and `/llms.txt`. 12 live Playwright runs on `/hedge-funds`, `/financial` and portal overview (desktop/mobile, light/dark): 0 page errors, 0 overflow, 0 light-mode low-contrast text, example-workflow label present, no old clock times, filed and intended company names both present, portal `noindex` present. |

### 1.5 Fixed 3 December 2026 (UTC) — public trust layer, crawlability and distribution

| Item | What changed | Verification |
|---|---|---|
| Public route manifest | Added `apps/web/src/lib/publicRoutes.js` as the single source of truth for 78 public routes: title, description, canonical alias, breadcrumbs, sitemap/llms visibility and last-modified date. `/app/terminal` is canonical; `/terminal` redirects to it and is excluded from generated files. `/policy` canonicalises to `/privacy`. Private paths are filtered before generation. | `npm run generate:public` and `npm run verify:public`; route manifest test in `publicRoutes.test.js`. |
| Generated crawl files | `sitemap.xml`, `llms.txt` and `markets.json` are generated from the manifest by `apps/web/tools/generate-llms.js`; the web build fails if generation fails. The sitemap contains 72 public URLs and the llms file contains 72 entries. `/leaderboard` was removed from both because it is an authenticated app surface, not a public trust page. | `npm run build`; 72 sitemap URLs; `xmllint --noout`; no `/leaderboard` entry; `robots.txt` still disallows admin, staff, student, portal and shareholder routes. |
| Structured data and route metadata | Every public route now sets canonical, Open Graph and Twitter metadata from the manifest. JSON-LD adds `WebPage`, `BreadcrumbList`, `FAQPage`, `Dataset` and `Article` graphs; the existing Organization and WebSite graph remains. | The public audit checks title, description length, canonical path and required schema types on every generated route. |
| Markets atlas | Added `/markets`: five traded market groups plus digital-asset balances and listed-equity reference coverage, with sessions, example instruments, feed state and terminal links. The page displays no live prices and states that it is reference-only. | 72-route audit; `Dataset` schema; mobile/desktop light/dark screenshots. |
| Public research | Added `/research` and four `/research/:slug` notes on backtests, data standards, market structure and risk claims. Each note carries sources, an author, a reading time and `No external reviewer appointed`. | 72-route audit; `Article` schema; breadcrumbs resolve `Home → Research → Note`. |
| Data-source register | Added `/data-sources` with 8 providers and 5 source rules, plus coverage, delay, fallback and status labels. The methodology page links to it. | 72-route audit; source-register content review. |
| Public correction log | Added `/changelog` and a correction section on `/methodology` with 8 material corrections, dates, reasons and affected pages. | 72-route audit; correction entries match the internal shipping record. |
| Public audit gate | Added `scripts/audit-public.mjs` and `npm run audit:public`. It crawls every generated route at mobile and desktop, in light and dark, and checks HTTP status, title, description, canonical, one H1, an H2 outline, schema types, body text, horizontal overflow, light-mode contrast, reduced-motion behaviour, infinite CSS animation and keyboard focus. | `npm run audit:public`: 72 routes × 2 themes passed, 0 failures, 0 page errors. Console 429s from the rapid local audit burst were recorded but are not page errors. |
| Accessibility and layout corrections | Replaced the clipping page-head marquee with static, wrapping status chips. Added the missing H2s on `/pricing`, `/faq` and the public terminal; removed the duplicate mobile H1; added light-mode contrast overrides for team, program, fund-status and TBC gold surfaces. | Full audit pass; targeted screenshots at 1440×1100 and 390×844 in light and dark. |
| Tests and release gates | Added `publicRoutes.test.js` (unique paths, metadata lengths, ten real feature pages, private-path filtering, breadcrumbs and research-note coverage). | `npm run lint`; 61 web tests; `npm run build`; `npm run verify` (Academy 17/76/347, public routes 78/72/4, release guards, security audit). |

| Production deployment | Committed the public-trust package as `8f1fc57`, the audit/contrast fix as `e376647` and the audit resilience fix as `f4aaab9`, then deployed `dist/apps/web/` by rsync. Production serves `assets/index-BLf81h0d.js` and `assets/index-tzhan1Cg.css`; the pre-deploy web archive is `/var/www/tradingbible/backups/pre-deploy-20261203T062920Z.tar.gz`. | Production audit: **72 routes × 2 themes passed**, 0 failures. The 545 recorded console entries were the expected API/ads 429s from the audit burst; 0 uncaught page errors. `/markets`, `/research`, the four research notes, `/data-sources`, `/changelog`, `/methodology`, `/faq` and `/app/terminal` returned 200. `sitemap.xml` has 72 URLs and `llms.txt` 72 entries. Full record: `docs/security/evidence/2026-12-03-public-trust-layer.md`. |

### 1.6 Fixed 5 December 2026 (local) — MarketLab and external-readiness evidence

| Item | What changed | Verification |
|---|---|---|
| MarketLab suite | Added public screener, heatmaps, calendars, news flow, portfolio ledger, yield curves, options chain/Greeks, macro map, PineLite lab and MCP server pages under `/markets/*`, `/pine` and `/mcp`. | Full 82-route public audit passed in light and dark; web tests 16 files / 82 tests. |
| Equity and ETF feeds | Nasdaq public screener and calendars; Yahoo/CNBC quote fallback; bond ETF basket. | 3,000 stock rows, 2,500 ETF rows, 17 bond rows; earnings/dividends/IPO probes returned 9/41/1 rows for the tested dates. |
| Crypto and DEX feeds | Binance 24h ticker with CoinGecko market-cap enrichment and full fallback; DexScreener search with self-pair and zero-liquidity filtering. | 250 crypto rows (Binance); 202 DEX rows on retest; CoinGecko fallback path exercised when Binance was unreachable. |
| Options | Nasdaq delayed chain primary; Yahoo cookie+crumb chain fallback; Black-Scholes IV/Greeks computed server-side. | AAPL 8 expiries / 486 rows from Nasdaq; SPY 8 expiries / 1,200 rows from `yahoo-options`. |
| News flow | Yahoo Finance RSS plus Nasdaq category RSS, deduplicated and labelled. | 80 markets items; 76 tech items; both source labels present. |
| Yield curve and macro | US Treasury daily par curve merged across years; World Bank annual indicators with per-metric years. | 14 curve points, 260 history points; 38 countries with per-indicator year metadata. |
| Economic calendar resilience | Forex Factory weekly feed now caches, serves stale data with a label, and falls back to Nasdaq's public daily calendar when rate-limited. | Forex Factory returned `429 retry-after: 241`; fallback returned 286 Nasdaq events, labelled `source: nasdaq`, `delayed: true`, `impactEstimated: true`. |
| Runtime source inventory | Added `/data-sources` API manifest and expanded public register with runtime counts, key names (never values), delay and licensing non-claims. | 17 providers: 9 keyless, 11 wired, 9 configured, 6 expansion. |
| MCP | Added read-only stdio server with 8 bounded tools over public GET endpoints. | `initialize`, `tools/list`, `get_quote`, bounded `screen_market`/`get_options` and `get_macro` passed; exit 0. |
| External readiness scripts | Added read-only DNS, Stripe and production-host preflight scripts plus a real-member terminal Playwright audit. | DNS found Hostinger MX, SPF `~all`, DMARC `p=none` without `rua`, no common-selector DKIM; Stripe live account charges/payouts enabled, `card_payments` active, Stripe-hosted domains Apple Pay active, `tradingbible.app` not registered, five price env names absent. |
| Readiness documents | Added market-data cost/coverage matrix, Monarx readiness, email-authentication readiness, payment-activation readiness and the 5 December evidence record. | Docs reviewed; no secrets included. Full record: `docs/security/evidence/2026-12-05-marketlab-data-and-readiness.md`. |
| Production deployment | Backed up the SPA and API source, deployed `dist/apps/web/` by rsync and `apps/api/src/` without delete, restarted `tradingbible-api`, and deployed a shared table-header contrast correction after the first audit. | PM2 online, `/health` 200, `/api/data-sources` 200 with 17 providers, crypto 250 rows, AAPL options 486 rows, economic calendar 106 events, news 80 items, macro 38 countries. Full **82 routes × 2 themes** production audit passed. Backups: `web-dist.20261206T024016Z.tgz`, `api-src.20261206T024016Z.tgz`, `web-dist-precontrast.20261206T024429Z.tgz`. |

## 2. Blocked — external

### 2.1 Live Stripe checkout and webhook acceptance

**Status:** Blocked — external for a completed purchase and webhook; price-ID configuration is open.  
**Current behaviour:** A read-only live-mode Stripe check on 5 December 2026 found `charges_enabled` and `payouts_enabled` true, `card_payments: active`, `transfers: active`, and a business type of company. The app uses Stripe-hosted Checkout with automatic payment methods. `buy.stripe.com` and `checkout.stripe.com` report Apple Pay and Google Pay active; `tradingbible.app` is not registered as a Stripe payment-method domain (that is only needed for a custom-domain Stripe.js/Payment Element flow). No live charge, refund or real webhook delivery was performed.  
**Prior test-mode evidence:** The exact app routes created checkout sessions for Premium monthly ($19.99), Premium annual ($199), Platform Teams monthly ($199), Academy individual ($150), Academy Pro ($199), Academy Family ($299), Academy Teams ($499) and a $25 wallet deposit. All were `livemode: false` and matched the expected mode and amount. Test payments were completed through Stripe test PaymentIntents and subscription invoices, then test subscriptions were cancelled; one incorrect Teams $19.99 test price was refunded. The hosted Checkout browser path was not completed. A temporary sandbox harness that confirmed PaymentIntents without `return_url` was removed; the app's Checkout Sessions include `success_url`/`cancel_url`. The `/stripe/webhook` handler accepted a correctly signed `customer.subscription.updated` event (`200`) and rejected an invalid signature (`400`) in a local harness with mocked user storage.  
**What is missing:**

- A real non-admin learner account for the hosted Checkout, webhook and seat-redemption flow.
- Real webhook delivery and a completed refund/cancellation test.
- Explicit written authorisation before any live charge.
- Live price IDs for `STRIPE_PRICE_PREMIUM_ANNUAL`, `STRIPE_PRICE_ACADEMY_FAMILY`, `STRIPE_PRICE_ACADEMY_PRO`, `STRIPE_PRICE_ACADEMY_TEAM` and `STRIPE_PRICE_TEAMS`; the read-only check found these environment names absent.
- Confirmation that every fallback/inline price matches the public price page and the Stripe Price object.
- Confirm the Platform Teams price. The code and AdminPortal currently use **$199/month**, not $19.99; if Teams should be $19.99, the product copy and price must change together.

**Environment names:** `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PREMIUM`, `STRIPE_PRICE_PREMIUM_ANNUAL`, `STRIPE_PRICE_ACADEMY`, `STRIPE_PRICE_ACADEMY_FAMILY`, and optionally `STRIPE_PRICE_ACADEMY_PRO`, `STRIPE_PRICE_ACADEMY_TEAM`, `STRIPE_PRICE_TEAMS`. Sandbox aliases use `STRIPE_SANDBOX_*`.

**Do not** take a live payment without authorisation. The existing fallback inline prices ($19.99/month, $199/year) are intentional and are not a substitute for a completed Stripe test.

### 2.2 TBC payment rails for plans and checkout

**Status:** Intentionally unavailable — authorisation required.  
**Current behaviour:** `POST /wallet/pay` returns `503 tbc_unavailable` for `intent: "tbc"` or `plan: "tbc"`. Plans and checkout settle in cash. TBC remains the in-app ledger currency, not legal tender, an on-chain token or an investment.  
**What is missing:**

- Written authorisation to enable TBC as a payment rail.
- Treasury/ledger policy covering conversion, settlement, refunds, reversals, tax and reconciliation.
- A price source or fixed conversion policy if TBC is to be valued.
- Legal confirmation that the rail does not create a security, deposit or e-money product.
- A deliberate rollout flag and admin controls.

No API key can substitute for this authorisation.

### 2.3 Virtual and physical card issuance

**Status:** Blocked — external.  
**Current behaviour:** The wallet shows both card products, but every production card is a preview only. `Register interest` creates a real `/tbc/support` ticket. A Lithic **sandbox** key is validated and a sandbox-only integration can create/close a virtual test card for an administrator when `LITHIC_SANDBOX_ISSUANCE_ENABLED=true` (or for all users only when `LITHIC_SANDBOX_ALLOW_ALL_USERS=true` on a dedicated staging instance). The sandbox card is clearly labeled, has no real funds, and its PAN/CVV are never stored or returned. No production card is issued, funded, activated or provisioned.  
**What is missing:**

- An approved production card issuer and card programme.
- Cardholder KYC/AML and terms acceptance.
- Production issuer credentials, programme/card-product IDs and webhook signing secret.
- Funding/custody arrangement and spending controls.
- Cardholder and privacy terms, fee disclosures and complaint handling.

**Recommended path:** Continue with Lithic for sandbox integration testing, then complete production programme approval, card-product configuration, KYC/AML, funding and webhook signing before any real card is issued. Stripe Issuing remains an alternative because Stripe is already integrated. Required for production: issuer approval, production API key, programme/card-product IDs, webhook secret, and authorisation to create cardholders/cards.

**Network route:** Pursue an approved issuer/BIN sponsor and issuer processor first; do not represent TradingBible as a Mastercard participant or issuer. The internal assessment, four intake answers and readiness checklist are in `docs/financial/mastercard-card-program-blueprint.md`. Board direction is all markets, sequenced by licensing readiness; no market is live, no network partnership exists, and no production card has been issued.

### 2.4 First real family/team purchase and seat redemption

**Status:** Blocked — external.  
**Current behaviour:** Family and Academy Teams checkout code and share-code redemption exist. No real purchase, seat allocation or redemption has been observed.  
**What is needed:** An authorised test purchase (test mode first) and a learner account to redeem the seat. This is a validation gap, not a missing UI.

### 2.5 Platform Teams self-serve seat invites

**Status:** Decision needed.  
**Current behaviour:** The platform Teams plan is not part of the public two-plan pricing surface. Academy Teams uses a share code. Copy describes support provisioning rather than self-serve email invitations.  
**Decision:** Either keep Teams support-provisioned, or define and build email invitations, seat acceptance, removal and billing rules. Do not add an invite UI until the product rules are approved.

### 2.6 Real-account production acceptance

**Status:** Blocked — external.  
**Current behaviour:** Production checks used mocked Supabase auth/API. No real production account, real TBC balance or real subscription was observed.  
**What is needed:** A real non-admin test account (or permission to create one), a real learner session and explicit permission to exercise account, wallet and billing flows. Do not read or copy the production `.env`; set credentials on the server or use a secret manager.

### 2.7 DocuSign

**Status:** Blocked — external.  
**Current behaviour:** The integration is real-only and refuses to run without complete credentials. No live envelope has been sent or signed.  
**Environment names:** `DOCUSIGN_INTEGRATION_KEY`, `DOCUSIGN_USER_ID`, `DOCUSIGN_ACCOUNT_ID`, `DOCUSIGN_PRIVATE_KEY`, `DOCUSIGN_CONNECT_HMAC_KEY`, `DOCUSIGN_AUTH_SERVER`, `DOCUSIGN_BASE_URL`, `DOCUSIGN_SEND_ON_CREATE`.

### 2.8 Fundraising packet, Form D and Regulation CF

**Status:** Blocked — external, legal and corporate records.
**Current behaviour:** The 20-document confidential packet is generated, branded and readable only by admins. Each instrument is marked `EXECUTION COPY · SIGNATURE REQUIRED` or `CONTROLLED RECORD · COMPANY USE`; none is an editable working copy. There is no public fundraising page, investment button, payment collection or securities issuance. The private-placement track is documented as Rule 506(b) plus a Regulation S offshore tranche; Regulation CF is a separate later track and is not qualified.
**What is missing:**

- Counsel review of the exact document version and the communications gate.
- IRS EIN issuance and notice (not yet issued; do not fill an EIN into any execution copy until the notice is in hand).
- Adopted bylaws, stock ledger/cap table and board approval of any share issuance.
- Confirmation of the exact filed name or a filed certificate of correction.
- Board authorization for the security, offering amount, minimum target, price, valuation cap and use-of-proceeds budget.
- A reconciled cap table, SAFE register, option pool and related-party disclosures.
- Audited or reviewed financial statements and the accountant identity.
- A filed Form D (the packet contains only a preparation worksheet; official Form D is filed through EDGAR).
- A registered intermediary, CRD number, escrow arrangement and qualified Regulation CF offering through the SEC/portal process.
- Production DocuSign credentials and a real-account envelope test.

**Environment names:** `FUNDRAISING_EXECUTION_ENABLED` (must remain unset or `false` until board and counsel authorization), plus every `DOCUSIGN_*` credential in §2.7. Do not set the execution flag merely to preview a document.

### 2.9 Company communication delivery

**Status:** Blocked — external and compliance.
**Current behaviour:** The registry has 45 branded email, SMS and in-app templates. The admin console can preview them and send a single test email only to the signed-in administrator. There is no bulk sender, member list, investor list or marketing automation. SMS is design-only.
**What is missing:**

- A verified `COMPANY_POSTAL_ADDRESS` before any commercial email is sent.
- A production SMTP sender with SPF, DKIM and DMARC verification for **commercial** email. Transactional auth email is configured and verified; the mailbox was restored on 29 November 2026. See `docs/security/evidence/2026-11-18-auth-email-smtp.md` and `docs/security/evidence/2026-11-29-auth-email-restored.md`.
- An SMS provider, documented consent records, quiet hours and opt-out handling.
- Counsel approval for fundraising templates and a controlled recipient/audience process.
- A real unsubscribe/preference centre and suppression-list handling for marketing email.

Fundraising templates remain restricted even if ordinary transactional email is configured. A test send to the administrator is not an investor communication or a send authorization.

### 2.10 Fund and asset-management offering

**Status:** Blocked — external and intentionally unavailable.  
**Current behaviour:** `/fund` presents TradingBible Capital as a proposed division **in formation**. There is no fund vehicle, outside capital, AUM, track record, PPM, subscription document or investor offering.  
**What is missing:** Fund entity, investment-adviser registration or exemption, PPM/LPA and subscription documents, auditor, administrator, prime broker, custody, AML/KYC programme, compliance manual, insurance, seed capital and a real track record. The public page must not claim any of these until they exist.

### 2.11 Email authentication and public signup

**Status:** Blocked — external DNS/provider access and product decision.  
**Current behaviour:** Login email delivery works, but the public read-only check on 5 December 2026 found Hostinger MX records, an SPF record ending in `~all`, a DMARC record of `v=DMARC1; p=none` without `rua=`, and no DKIM public key under 20 common selectors. Public signup remains gated behind `VITE_PUBLIC_SIGNUP_ENABLED` and the platform `signupsOpen` flag.  
**What is missing:**

- Hostinger-confirmed DKIM selector and public key.
- A DMARC reporting mailbox and `rua=` record; monitor, then quarantine, then reject.
- SPF cleanup to a single record with a hard fail after confirming every legitimate sender.
- DNS panel/API access or provider support authorisation to apply the records.
- An explicit product decision to open public signup after the records pass.

No DNS credentials were found in the workspace. The exact sequence is in `docs/security/EMAIL-AUTHENTICATION-READINESS.md`.

### 2.12 Monarx endpoint security

**Status:** Blocked — vendor and host authorisation.  
**Current behaviour:** Monarx is not installed. A prior read-only host check recorded Ubuntu 26.10, kernel 7.3.0-9-generic, no Monarx package/service/process and no agent credential. Monarx Protect is a PHP RASP extension; this application has no PHP runtime, so it would not protect the Node API or React SPA. The agent-only package may still scan files/processes, but the vendor must confirm support for the host and Node stack.  
**What is missing:** Monarx account and agent credential, written support confirmation for Ubuntu 26.10 (non-LTS) and the Node/Nginx host, an approved maintenance window, a detect-only rollout plan, and rollback evidence. See `docs/security/MONARX-READINESS.md`.

### 2.13 Licensed market data and global coverage

**Status:** Blocked — licensing/procurement.  
**Current behaviour:** MarketLab runs on keyless public feeds. US equities/ETFs and options are delayed; crypto and DEX are public best-effort; Treasury is daily; World Bank is annual; headlines are RSS. The UI labels source and delay.  
**What is missing:** Exchange-grade real-time and consolidated depth, exchange-reported options Greeks and implied volatility, global real-time coverage, redistribution/display rights and entitlement reporting. These require a licensed vendor or exchange agreement and budget. The research/cost matrix is in `docs/marketlab-data-sources.md`; no provider has been purchased or contacted.

## 3. Legal and corporate confirmations

| Item | Status | What is needed |
|---|---|---|
| Terms of Service §8.1 (Academy Pro licence) | Blocked — counsel | Counsel review of the licence scope, resale/redistribution restriction and termination wording. |
| Exact filed company name | Open — filing / counsel | The certificate prints `TradingBible Holdings. Inc.` and the date line says 2025 while the state filing is 2026. An execution copy of the Delaware certificate of correction is prepared at `docs/corporate/certificate-of-correction.md`; it is **not filed**. Until accepted, the exact filed name controls. |
| EIN | Open — IRS | No EIN notice is in company records. Apply through the IRS (free); record the CP 575/147C in controlled storage. Do not state “EIN on file” until received. |
| Bylaws, stock ledger and cap table | Open — corporate | Obtain the adopted bylaws and registered-agent minute book. Confirm whether any shares were issued. Reconcile the cap table before any SAFE, equity or option grant. |
| Authorized shares | Open — corporate/counsel | Only **5,000** shares are authorized at $0.0001 par. A charter amendment is required before any issuance that would exceed that amount. |
| Virtual-office agreement | Open — unsigned | The supplied agreement for `8 The Green #5405` has blank landlord and tenant signatures and no payment receipt. Do not present it as an executed lease or verified principal place of business. |
| Trademark ownership and registration | Open — IP/counsel | The intake form names **Malik Nlem individually**, not the company. No USPTO filing receipt or registration certificate is present. Execute a company assignment and verify USPTO status before claiming registration or exclusive company ownership. |
| D-U-N-S | Open — verification | 14-997-6777 is reported only; verify directly with D&B before external reliance. |
| Corporate registration details and public wording | Partially verified — counsel | Formation, file number, good standing, registered agent and authorized stock are verified. EIN, bylaws, stock ledger, lease, trademark assignment and the name correction remain open. |
| TB securities-issuer record | Blocked — counsel | Confirm that TradingBible Holdings, Inc. is the issuer of TB and that the private-record, no-offering and no-listing language is accurate. |
| Employment entity and workforce policy | Blocked — counsel | Confirm TradingBible Holdings, Inc. as the U.S. employing entity and review the global workforce policy. |
| Fund structure and offering | Blocked — counsel/regulatory | Entity, adviser registration/exemption, PPM, custody, AML/KYC and marketing restrictions. |
| Private-placement packet and SAFE terms | Blocked — counsel/board | Confirm Rule 506(b) and Regulation S eligibility, accredited-investor verification, board-authorized terms, valuation cap, minimum target, use of proceeds and closing conditions. |
| Form D and blue-sky filings | Blocked — filing | The packet contains a worksheet only. File official Form D through EDGAR within the applicable deadline and make any required state notice filings. |
| Regulation CF offering | Blocked — SEC/portal | Requires a registered FINRA intermediary, Form C qualification, audited or reviewed financials as applicable, escrow and ongoing reporting. The packet is preparation material, not a qualified offering. |
| Fundraising and investor communications | Blocked — counsel | Approve the exact copy, audience, timing and delivery channel. Private-placement messages must stay one-to-one and relationship-based; Reg CF messages must follow the qualified portal rules. |

## 4. Intentionally unavailable or honest empty states

These are not bugs and must not be “fixed” by inventing data:

- **Card previews:** `Not issued`; no PAN, expiry, CVV, balance, issuer/network claim or activation.
- **Fund documents:** empty state until real documents exist.
- **Fund performance/AUM:** no figures until a real vehicle and track record exist.
- **Signals:** failed feeds render an explicit empty state, never fabricated values.
- **TV providers:** 15 reference-only provider cards plus 7 streaming services; no fabricated streams. TStv inactive, Luft uncertain, YouTube TV/Pluto TV region-restricted.
- **Investor portal:** private, read-only records; no share price, market capitalisation or listing claim.
- **TBC:** ledger-backed in-app currency; member staking retired; no token sale or investment claim.

## 5. Credentials and authorisations requested

**Do not paste secrets into chat.** Set them in the server environment or a secret manager, then confirm they are available. The API `.env` must not be printed, copied or overwritten by an agent.

### Priority 1 — billing validation

- Stripe **test** secret and publishable key: received and validated in test mode.
- A real Stripe test webhook endpoint and its signing secret (the handler itself has passed a locally signed event test).
- Stripe test price IDs for Academy individual/family (Premium monthly/annual work through the fixed inline prices).
- A real test learner account.
- Written authorisation for one live charge and refund **after** test-mode acceptance; the live account already reports charges and payouts enabled.
- Live price IDs for `STRIPE_PRICE_PREMIUM_ANNUAL`, `STRIPE_PRICE_ACADEMY_FAMILY`, `STRIPE_PRICE_ACADEMY_PRO`, `STRIPE_PRICE_ACADEMY_TEAM` and `STRIPE_PRICE_TEAMS`.
- Rotate the test keys after acceptance because they were shared in chat.

### Priority 2 — cards

- Lithic **sandbox** key: received and validated; sandbox virtual card create/close passed.
- Production issuer/programme approval, production API key, programme/card-product IDs and webhook secret.
- Confirmation that KYC/AML, cardholder terms, privacy/fee disclosures and funding are approved.
- Explicit authorisation before creating any production cardholder or card.

### Priority 3 — TBC rails

- Written authorisation to enable TBC payments.
- Treasury/ledger and refund policy.
- Legal classification memo.
- Conversion/price-source decision.

### Priority 4 — legal, corporate and fund

- Counsel memos for Terms §8.1, corporate registration, TB issuer record and employment entity.
- Fund counsel and the service providers listed in §2.10.
- Fundraising counsel for the private-placement packet, SAFE terms, Form D worksheet and Regulation CF readiness memorandum.
- Board authorization for the exact offering terms before any DocuSign execution gate is opened.

### Priority 5 — production and optional integrations

- Real non-admin test account or permission to create one.
- DocuSign developer credentials listed in §2.7.
- A verified `COMPANY_POSTAL_ADDRESS` and counsel approval before commercial email. Transactional auth email is configured and verified as of 18 November 2026.
- An SMS provider, consent records and opt-out handling before SMS delivery.
- Optional market/AI keys: `ALPHA_VANTAGE_API_KEY`, `FINNHUB_API_KEY`, `DEEPSEEK_API_KEY` or `INTEGRATED_AI_API_URL`/`INTEGRATED_AI_API_KEY`.
- Optional D&B: `DNB_CLIENT_ID`, `DNB_CLIENT_SECRET`.
- Optional Circle x402: `CIRCLE_X402_SELLER_ADDRESS` and related settings.

## 6. Production verification (10 November 2026)

- Web assets deployed; `/`, `/fund`, `/investors`, `/academy`, `/pricing`, `/admin/fundraising-documents`, `/admin/communications` and `/llms.txt` return `200`.
- API health returns `200`; PM2 `tradingbible-api` is online.
- The production API loads the 20-document fundraising manifest and both new admin routers.
- `/api/admin/fundraising-documents`, `/api/admin/fundraising-documents/executions` and `/api/admin/communications/templates` return `401` without an admin session; no fundraising packet or template registry is public.
- The new admin page chunks return `200` from the production build. The packet ZIP was generated and parsed locally: 43 entries, 8.8 MB, including all 20 DOCX/PDF pairs, the manifest, the communications pack and the README.
- The fundraising execution gate remains locked. No production `FUNDRAISING_EXECUTION_ENABLED`, DocuSign, SMTP or postal-address value was read or changed.
- Production TV geometry verified at 1440×900: expanded panel left/top sat on the sidebar/topbar lines and stayed inside the viewport.
- Production card previews verified at the ISO/IEC 7810 ID-1 ratio (`1.586`), with `NOT ISSUED` / `PREVIEW ONLY` and no long digit sequence.
- Production acceptance still used mocked Supabase auth/API for the authenticated checks; see §2.6. No real charge, card issuance, TBC payment, securities issuance or investor communication was performed.
- Authenticated admin UI acceptance still needs a real admin session.

### Admin rebuild deployment (10 November 2026)

- Commit `a4645d6` deployed: Atelier admin shell, centralized route catalogue, product/Academy/challenges/signals/community/affiliates/public-site/compliance operator pages, and the public no-offering fundraising page.
- Production returns `200` for `/fundraising`, `/admin`, `/admin/product-surfaces`, `/admin/academy`, `/admin/challenges`, `/admin/signals`, `/admin/community`, `/admin/affiliates`, `/admin/public-site`, `/admin/compliance`, `/admin/fundraising-documents` and `/admin/communications`.
- The new admin chunks (`AdminOperationsPages`, `AdminPortal`, `FundraisingStatusPage`) and the current CSS/entry bundles return `200`.
- `/api/admin/users`, `/api/admin/affiliates`, `/api/admin/health`, `/api/admin/fundraising-documents` and `/api/admin/communications/templates` return `401` without an admin session.
- `/llms.txt` no longer lists `/admin`, `/staff` or test-only routes.
- The production `/fundraising` bundle contains the no-offering, no-sale and Form D not-filed language; no investment button or payment link is present.
- Authenticated admin UI acceptance still needs a real admin session; no authentication was bypassed.

## 7. Current safe state

The app can be deployed and used with the current truthful states:

- Free accounts and TradingBible Premium ($19.99/month or $199/year) remain the public plans.
- TBC wallet is ledger-backed and shows virtual/physical card products as previews.
- Card interest creates a support ticket.
- The fund page is a status page, not an offering.
- No live payment, card issuance or TBC payment rail is enabled without the authorisations above.
