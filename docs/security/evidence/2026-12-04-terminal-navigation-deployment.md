# Public navigation and unified terminal — 4 December 2026

**Scope:** public header navigation, public and member terminal shell, terminal tabs, indicator routing, TV/live-chat layering and production deployment.
**Commits:** `b9bc2f8` (navigation and terminal package), `c4cd44e` (public terminal heading), `ffa93ea` (member navigation wording).
**Production assets:** `assets/index-DBIFlsl7.js`, `assets/index-A4fJKDmp.css`.
**Production build:** 3,083 modules transformed; 72 sitemap URLs and 72 `llms.txt` entries generated.

## What shipped

- `apps/web/src/lib/publicNavGroups.js` is the single 12-group public navigation source: Features, Markets, Hedge Funds, Terminal, Programs, Affiliates, Launch, Academy, Company, Team, Investors and TBC.
- `PublicMegaNav` provides hover/focus desktop dropdowns, an overview link per group, Escape close and focus-leave close. `PublicMobileNav` renders the same groups as an accordion.
- Both the homepage and `PublicSiteShell` use the shared navigation. Pricing and login remain visible at 1440px; compact navigation shows pricing from 1280px and the menu-only state is limited to narrower widths.
- Member navigation headers now show the TradingBible name instead of the generic “All sections” wording.
- `/app/terminal` is the fullscreen terminal for public visitors and authenticated members. Legacy `desk` and `fullscreen` query parameters are removed on arrival.
- Terminal tabs now include Chart, Order Flow, Footprint, Heatmap, DOM, TV and News. The TV tab is a real provider viewer, not a link card.
- Indicators no longer have a separate page. `/app/indicators` redirects to `/app/terminal?view=indicators`; the picker opens over the chart. Search results and analytics links point to the same route.
- Split and quad panes keep independent symbol, timeframe, chart type, drawings, indicators and zoom state. The single-chart host rebuilds when returning from a pane layout or desk tab, and saved viewport ranges reload from `tb:chart-range:v1:*`.
- Collapsing the right market panel now leaves the side rail visible so the panel can be reopened.
- TV and live-chat utility buttons remain above the terminal; TV opens muted with channel selection.
- The single-chart stage and chart render `rgb(0, 0, 0)` in the dark terminal theme.

## Verification

| Check | Result |
|---|---|
| `npm run lint --prefix apps/web` | Passed. |
| `npm run test --prefix apps/web` | 12 files, 61 tests passed. |
| `npm run build --prefix apps/web` | Passed; 3,083 modules transformed. |
| `npm run verify` | Academy 17 paths / 76 courses / 347 lessons; public routes 78 / 72 sitemap / 72 llms / 4 research notes; release guards passed; security audit passed for 1,563 tracked files with the two known large-file skip warnings. |
| Targeted local public audit | 7 public routes and `/app/terminal` passed in light and dark. |
| Production public audit | 72 routes × 2 themes passed. Report: `.tmp/public-audit-2026-12-04T05-53-27-574Z.json`. 441 non-fatal console entries were recorded from quote/ticker and third-party requests. |
| Production route smoke test | `/`, `/features`, `/pricing`, `/app/terminal`, `/tv`, `/login` returned HTTP 200. |
| Production browser check | Desktop header exposed all 12 groups; Company dropdown opened on hover; login and pricing were visible at 1440px. Mobile accordion exposed all groups and Company sublinks. |
| Production terminal check | `?desk=1&fullscreen=1` was stripped to `?symbol=BTCUSD&view=chart`; stage and chart background were `rgb(0, 0, 0)`; Chart, Order Flow, Footprint, Heatmap, DOM, TV and News tabs rendered. |
| Production TV check | The TV tab mounted a visible YouTube provider iframe. The floating TradingBible TV panel and live-chat widget opened above the chart. |
| Indicator deep link | `/app/indicators` resolved to `/app/terminal?view=indicators` with the Indicators picker visible over the chart. |

## Remaining limits

- The authenticated terminal was verified by code inspection, lint and build, but not with a real member session because no test account was available.
- The existing production CSP does not allow the optional `https://www.youtube.com/iframe_api` script. Provider iframes still render with muted autoplay, and the floating TV/chat widgets remain available. No security-header change was included in this deployment.
- No fund vehicle, AUM, track record, investor offering, card programme or live gate exists. The real-data-only portal and prior pre-launch statuses are unchanged.
- Monarx agent installation was not part of this deployment and remains pending explicit safety review and confirmation.
