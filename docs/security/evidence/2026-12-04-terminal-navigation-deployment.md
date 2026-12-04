# Public navigation and unified terminal — 4 December 2026

**Scope:** public header navigation, public and member terminal shell, terminal tabs, indicator routing, TV playback controls, shared split/quad tools, `/tv` live-status placement and production deployment.
**Commits:** `b9bc2f8` (navigation and terminal package), `c4cd44e` (public terminal heading), `ffa93ea` (member navigation wording), `4cb7b46` (TV playback controls and YouTube CSP), `7c211be` (single shared split/quad tool rail), `326b25a` (`/tv` live-status clearance).
**Production assets:** `assets/index-lF8pOSJm.js`, `assets/index-BY0HA4OS.css`, `assets/TvPage-fYVnO3gw.js`.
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
- The fullscreen deck now renders one shared left tool rail. Per-pane horizontal toolbars are removed; the pane header keeps only symbol, timeframe and chart type. Drawing tool, magnet, lock and drawing visibility are shared across all panes, and indicators, settings, actions and undo/redo/delete follow the pane last used. The active pane has a gold border.
- Collapsing the right market panel now leaves the side rail visible so the panel can be reopened.
- TV and live-chat utility buttons remain above the terminal; TV opens muted with channel selection. The TV tab now exposes explicit play/pause and speaker controls in addition to the provider controls.
- The single-chart stage and chart render `rgb(0, 0, 0)` in the dark terminal theme.

## YouTube CSP and control follow-up

- `deploy/security/nginx-security-headers.conf` now includes `https://www.youtube.com` in `script-src`, matching the existing YouTube frame permission.
- Production CSP was updated at `/etc/nginx/snippets/tradingbible-security-headers.conf`. The pre-change file is backed up at `/var/www/tradingbible/backups/nginx-security-headers-20261204T061502Z.conf`.
- `nginx -t` passed and Nginx was reloaded. The live response now contains `script-src ... https://www.youtube.com`.
- Production verification showed `https://www.youtube.com/iframe_api` returned HTTP 200, `window.YT.Player` was available and the TV iframe rendered without CSP console errors.
- The TV tab now exposes an explicit play/pause button and speaker button. Browser checks toggled “Pause TV” ↔ “Play TV” and “Unmute TV” ↔ “Mute TV” successfully.

## `/tv` live-status clearance

- On `/tv`, the live video stage is absolutely positioned. While a channel was playing, the footer became the only in-flow child, so the “LIVE TV · …” pill rendered at the top of the viewport underneath the fixed market ticker.
- The footer now uses `mt-auto` and `shrink-0` so it always sits at the bottom of the TV stage. The floating previous/sound/next transport moved up to `bottom-20`, leaving a clear gap above the status pill.
- Production verification at 1440×900 and 390×844 found the market ticker occupying the top 36px, the status pill at y=858/806, no page errors, and the new `TvPage-fYVnO3gw.js` chunk loaded.

## Verification

| Check | Result |
|---|---|
| `npm run lint --prefix apps/web` | Passed. |
| `npm run test --prefix apps/web` | 12 files, 61 tests passed. |
| `npm run build --prefix apps/web` | Passed; 3,083 modules transformed. |
| `npm run verify` | Academy 17 paths / 76 courses / 347 lessons; public routes 78 / 72 sitemap / 72 llms / 4 research notes; release guards passed; security audit passed for 1,565 tracked files with the two known large-file skip warnings. |
| Targeted local public audit | 7 public routes and `/app/terminal` passed in light and dark. |
| Production public audit | 72 routes × 2 themes passed. Report: `.tmp/public-audit-2026-12-04T06-54-34-653Z.json`. 582 non-fatal console entries were recorded from quote/ticker and third-party requests; no terminal errors were found. |
| Production route smoke test | `/`, `/features`, `/pricing`, `/app/terminal`, `/tv`, `/login` returned HTTP 200. |
| Production browser check | Desktop header exposed all 12 groups; Company dropdown opened on hover; login and pricing were visible at 1440px. Mobile accordion exposed all groups and Company sublinks. |
| Production terminal check | `?desk=1&fullscreen=1` was stripped to `?symbol=BTCUSD&view=chart`; stage and chart background were `rgb(0, 0, 0)`; Chart, Order Flow, Footprint, Heatmap, DOM, TV and News tabs rendered. |
| Production split/quad check | Split and quad rendered two and four panes with zero per-pane toolbars and one shared left rail. A tool selected in the rail appeared in both panes; drawing on the active pane persisted to its pane-scoped storage; shared undo removed it and redo restored it. The active pane had the gold border. |
| Production TV check | Re-verified on the current `index-lF8pOSJm.js` build with a disposable premium test account. The TV tab mounted a YouTube iframe; `iframe_api` returned 200 and `window.YT.Player` was available. Pause TV → Play TV → Pause TV and Unmute TV → Mute TV → Unmute TV all toggled; no CSP console errors were recorded. |
| Production `/tv` page check | Desktop 1440×900 and mobile 390×844 rendered the “LIVE TV · …” pill at the bottom (y=858/806), clear of the 36px market ticker. The previous/sound/next transport sat above it with no overlap and no page errors. |
| Indicator deep link and active-pane controls | `/app/indicators` resolved to `/app/terminal?view=indicators` with the Indicators picker visible over the chart. In split, the shared rail’s Indicators button opened the picker for the last-used pane. |

## Remaining limits

- The authenticated terminal was verified with a disposable premium test account, not a real member account. Real-account browser checks still need a member session.
- No fund vehicle, AUM, track record, investor offering, card programme or live gate exists. The real-data-only portal and prior pre-launch statuses are unchanged.
- Monarx agent installation was not part of this deployment and remains pending explicit safety review and confirmation.
