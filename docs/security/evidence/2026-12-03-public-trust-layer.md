# Public trust layer, crawlability and distribution — 3 December 2026

**Scope:** public web routes, generated crawl files, structured data, public audit gate and production deployment.  
**Commits:** `8f1fc57` (public-trust package), `e376647` (audit pacing and blog contrast), `f4aaab9` (audit resilience), `e0bf5f6` (deployment evidence).  
**Production assets:** `assets/index-BLf81h0d.js`, `assets/index-tzhan1Cg.css`.  
**Pre-deploy web archive:** `/var/www/tradingbible/backups/pre-deploy-20261203T062920Z.tar.gz`.

## What shipped

- `apps/web/src/lib/publicRoutes.js`: 78 public routes with title, description, canonical alias, breadcrumbs, sitemap/llms visibility and last-modified date.
- Generated `sitemap.xml` (72 URLs), `llms.txt` (72 entries) and `markets.json` from the route manifest.
- `/markets`: five traded market groups plus digital-asset and listed-equity reference coverage; no prices displayed.
- `/research` and four `/research/:slug` notes with sources, author, reading time and `No external reviewer appointed`.
- `/data-sources`: 8 sources and 5 source rules.
- `/changelog`: 8 material corrections; the same register is linked from `/methodology`.
- Per-route canonical, Open Graph and Twitter metadata; JSON-LD for WebPage, BreadcrumbList, FAQPage, Dataset and Article.
- `scripts/audit-public.mjs` and `npm run audit:public` / `npm run audit:public:prod`.
- `apps/web/src/lib/publicRoutes.test.js`: 5 route-manifest tests.
- Public layout fixes: static status chips instead of the clipping marquee; missing H2s on `/pricing`, `/faq` and `/app/terminal`; duplicate mobile H1 removed; light-mode contrast overrides for team, program, fund-status, TBC gold and blog ad surfaces.
- `/leaderboard` removed from the sitemap and `llms.txt` because it is an authenticated app surface.

## Verification

| Check | Result |
|---|---|
| `npm run lint` | Passed for web and API. |
| `npm test --prefix apps/web` | 12 files, 61 tests passed. |
| `npm run build` | Passed; generated 72 sitemap URLs, 72 llms entries, 5 market groups. |
| `npm run verify` | Academy 17/76/347; public routes 78/72/4; release guards passed; security audit passed with the two known large-file warnings. |
| Local public audit | 72 routes × 2 themes passed; 0 failures. |
| Production public audit | 72 routes × 2 themes passed; 0 failures. The 545 console entries were expected API/ads 429s from the audit burst; 0 uncaught page errors. |
| Production routes | `/markets`, `/research`, `/research/a-backtest-is-not-a-track-record`, `/data-sources`, `/changelog`, `/methodology`, `/faq`, `/app/terminal`, `/sitemap.xml`, `/llms.txt` and `/markets.json` returned 200. |
| Sitemap and llms | 72 URLs and 72 entries; no `/leaderboard`; new routes present. |
| `robots.txt` | Allows `/`; disallows `/admin/`, `/staff/`, `/student/`, `/hedge-funds/portal/` and `/investors/shareholders/`. |
| Sitemap XML | `xmllint --noout` passed. |

## Audit checks

Each generated route is checked at 390×844 and 1440×900, in light and dark:

- HTTP status.
- Title and description length.
- Canonical path.
- Exactly one H1 and at least one H2.
- Required structured-data types.
- Body text presence.
- Horizontal overflow at mobile and desktop.
- Light-mode text contrast.
- Reduced-motion preference and absence of infinite CSS animations.
- Keyboard Tab reaches an interactive element.
- Uncaught page errors.

The audit reuses one browser context per theme for cache, creates a fresh page per route, retries transient navigation failures and retries a 200-but-empty SPA shell before judging the page.

## Remaining limits

- No fund vehicle, AUM, track record, investor offering or live gate exists; the portal continues to show real requirements and empty states.
- No market or card programme is described as live without approvals.
- Programmatic instrument pages were not created because there is no real per-instrument data source or unique explanation; they would be thin pages.
- Separate `/guides/:slug` pages were not created; the guide hub and the ten real feature detail pages are indexed.
- A formal page-weight budget gate and Lighthouse run remain follow-ups. The main bundle is about 711 KB (217 KB gzip); `markets.json` is fetched separately.
- Public signup remains disabled by `VITE_PUBLIC_SIGNUP_ENABLED=false`.
