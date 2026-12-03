# Andra Markets — full public-site scan

**Scan date:** 2 December 2026  
**Target:** `http://andramarkets.com/` (redirects to `https://andramarkets.com/`)  
**Method:** REA browser scenario on the homepage and nine core templates, plus a full sitemap crawl of all 2,480 URLs.  
**Purpose:** Understand what a disciplined, editorial, programmatic markets publisher does well, identify its measurable gaps, and convert both into a concrete TradingBible public-site plan. This is a competitive review, not a copy brief.

---

## 1. Executive summary

Andra is not a fund and not a broker. It is a **static, editorial, programmatic markets-research publisher** with an unusually broad long tail: 2,480 public pages, almost all of them company pages, all returning HTTP 200, each with a unique title and description, a canonical URL and a median of 912 words.

Its strengths are **clarity, consistency, content depth, internal-link discipline and a single strong metaphor** — “markets, on the record” — expressed through a world map, restrained typography, real tools and an explicit sources/methodology layer.

Its weaknesses are equally measurable:

- Only **92 of 2,480 pages (3.7%)** carry structured data.
- **8 pages have no H1** and another **8 have no H2**; all eight H1 omissions sit in the `hedge-fund-data` section.
- One simulator has a **canonical pointing at a different simulator**, and one title is duplicated.
- The `hedge-fund-data` pages are extremely thin: **12–76 words**, no H1 on eight of nine children, and almost no explanatory content.
- The site is broad but shallow in the places where trust matters most: fund data, methodology and regulatory context.

The lesson for TradingBible is not “publish 2,480 pages.” It is:

1. **Breadth is a distribution strategy; depth is a trust strategy.** Andra has both, but its weakest pages are in the highest-trust section.
2. **One metaphor, repeated everywhere, beats twenty disconnected screens.**
3. **Every public figure needs a label, a source and a timestamp.** Andra does this better than most; it still leaves structured-data and fund-data gaps we can surpass.
4. **TradingBible already has the harder product depth** — terminal, journal, risk, portfolio, fund workspace, wallet, academy. The public site should expose more of that depth in indexable, sourced pages without inventing live data.

---

## 2. Evidence base

| Evidence | What it covers |
|---|---|
| REA homepage scenario | DOM, accessibility tree, URL history, console, page errors and network. Homepage evidence: `ev_6c620160cf393ac6746a9c4c8d63c02426f8e658889f9976f4e6f47dc77b57ba`. |
| REA core-template scenario | Markets, research, hedge-fund data, tools, crypto, careers, contact, account and legal templates. Evidence: `ev_bcc85e5704c708f8f91780ca1fdb28511549eeb0f5868aeb7ca900f1eb19e819`. |
| Sitemap inventory | `https://andramarkets.com/sitemap.xml`, saved at `.tmp/andra-sitemap.xml`. 2,480 URLs. |
| Full crawl | `.tmp/andra-scan.jsonl`, 2,480 rows, six workers. Fields: status, bytes, elapsed ms, title, description, canonical, H1, H2, word count, internal-link count, external hosts, schema types and error. |
| Local assets | Homepage HTML/CSS/JS retained in `.tmp/andra/` for design and delivery analysis. |

No authenticated area, private data or write action was accessed. No Andra content is reproduced in TradingBible.

---

## 3. Inventory

All 2,480 URLs returned **HTTP 200** with **zero crawl errors**.

| Section | Pages | Share | Median words | Median HTML | Pages with schema |
|---|---:|---:|---:|---:|---:|
| Companies | 2,094 | 84.4% | 913 | 52 KB | 0 |
| Crypto | 106 | 4.3% | 865 | 59 KB | 0 |
| Chart of the day | 66 | 2.7% | 466 | 19 KB | 0 |
| Reports | 66 | 2.7% | 2,454 | 48 KB | 65 |
| Market history | 37 | 1.5% | 522 | 30 KB | 0 |
| FX | 27 | 1.1% | 1,933 | 34 KB | 26 |
| Calendar | 12 | 0.5% | 1,730 | 55 KB | 0 |
| Lab | 12 | 0.5% | 378 | 18 KB | 0 |
| Break into Wall Street | 10 | 0.4% | 1,935 | 36 KB | 0 |
| Dashboards | 10 | 0.4% | 345 | 48 KB | 0 |
| Simulators | 10 | 0.4% | 453 | 18 KB | 0 |
| Hedge-fund data | 9 | 0.4% | **22** | 5 KB | 0 |
| Single pages and hubs | 31 | 1.3% | — | — | 1 |

The single pages include the homepage, markets, research, research map, tools map, methodology, sources, legal, privacy, contact, careers, live markets, world, central banks, fed rates, recession watch, firms, interview prep, interview simulator, recruiting calendar and application tracker.

### What the shape says

- **84% of the site is one programmatic template.** The company page is the engine. It is not an afterthought.
- **Research is not the biggest section by count, but it is the deepest.** Reports average 2,454 words; FX averages 1,933; career content averages 1,935.
- **The hedge-fund section is the weakest section by content depth.** Nine pages, median 22 words, eight missing H1. It looks like an interactive data card, not an editorial product.
- **The long tail is deliberate.** Company, crypto, FX, chart and report pages create thousands of specific search entry points.

---

## 4. Metadata, structure and technical SEO

| Check | Result | Assessment |
|---|---:|---|
| HTTP 200 | 2,480 / 2,480 | Excellent crawl hygiene. |
| Crawl errors | 0 | Excellent. |
| Unique title | 2,479 / 2,480 | One duplicate (`Panic Test`). |
| Title present | 2,480 / 2,480 | Complete. |
| Meta description present | 2,480 / 2,480 | Complete. |
| Canonical present | 2,480 / 2,480 | Complete. |
| Canonical self-reference | 2,479 / 2,480 | One mismatch: `guess-the-fed` points to `panic-test`. |
| H1 present | 2,472 / 2,480 | Eight omissions, all in `hedge-fund-data`. |
| H2 present | 2,464 / 2,480 | Sixteen omissions, concentrated in hub and hedge-fund pages. |
| JSON-LD present | 92 / 2,480 (3.7%) | Major gap. |
| Median title length | 37 chars | Short but usable. |
| Median description length | 212 chars | Long; some will truncate in search. |
| Median word count | 912 | Strong for programmatic pages. |
| Median response | 739 ms | Acceptable for a static site behind a CDN. |
| P95 response | 921 ms | Stable. |
| Median HTML | 51 KB | Lean. |
| P95 HTML | 59 KB | Lean. |
| Largest HTML | ~1.2 MB | A small number of outliers; needs a budget. |
| Median internal links | 21 | Disciplined internal linking. |
| External hosts | LinkedIn and TikTok on 2,454 pages; official statistics and exchange sources on research pages | Consistent social and citation footprint. |

### Structured-data gap

Only 92 pages carry JSON-LD:

- `Organization` + `WebSite` on the homepage.
- `Article` on 91 report/FX pages.

There is **no `Dataset`, `FAQPage`, `BreadcrumbList`, `ProfilePage`, `Corporation`, `FinancialProduct` or `ItemList`** on the pages where those types would be most valuable. For a site whose core asset is structured market data, that is a significant missed opportunity.

### Structural gaps

- **8 missing H1s** — `hedge-fund-data/attention`, `jets`, `orbit`, `insiders`, `positioning`, `power`, `predictions`, `ships`.
- **16 missing H2s** — the hedge-fund hub and children, plus careers, contact, crypto, dashboards, markets, research-map and tools-map.
- **1 duplicate title** — two simulator pages share `Panic Test: Andra Markets Simulators`.
- **1 canonical mismatch** — `simulators/guess-the-fed/` canonicals to `simulators/panic-test/`.
- **Thin hedge-fund pages** — 9 pages, median 22 words, no explanatory methodology, no disclosures, no “what this data is not” section.

These are not fatal. They are exactly the places where a competitor can be more rigorous.

---

## 5. Design and experience

### The core idea

Andra’s homepage is a **world map**, not a dashboard. The headline is “Markets, on the record.” The map is the navigation. The sections are Markets, Research, Hedge Fund Data, Tools, Crypto, Careers, Contact, Sign in and Account. The visual language is black, white, restrained type, a single accent, generous spacing and almost no decorative chrome.

The metaphor is consistent:

- **Homepage:** the world.
- **Markets:** countries and exchanges.
- **Research:** a research map.
- **Tools:** a tools map.
- **Company pages:** a single record in the map.
- **Reports:** the written record.
- **Methodology and sources:** the audit layer.

That is the strongest thing about the site. A visitor learns the model once and can predict where everything lives.

### Page anatomy

A typical company page is not a thin quote page. It combines:

- A clear H1 and a short orienting description.
- A price/chart or market summary.
- Multiple H2 sections (median 12 per page) covering the company, market context, peers, financials or events.
- Internal links to adjacent companies, markets and research.
- A stable canonical and metadata pair.

The depth is doing real work: 2,094 company pages at a median of 913 words is not a doorway-page farm. It is a content system.

### Interaction

The site uses draggable/pinchable maps, tabs, sortable tables, charts, simulators and live-market widgets. The interactions are subordinate to the content: the map is navigation, not a gimmick. The tools are framed as tools, not as proof of a fund or a licence.

### What to borrow

1. **One metaphor, repeated.** TradingBible needs a public organising idea as strong as “markets, on the record.” A candidate: “Your trading, on the record.” The journal, terminal, risk and fund workspace all support it.
2. **Restraint.** Dark editorial surfaces, one accent, typographic hierarchy, no dashboard confetti.
3. **A map or index for every content family.** Companies, markets, guides, research, tools, academy paths.
4. **Every page has an orientation sentence.** Not a keyword-stuffed H1 and a wall of widgets.
5. **Methodology and sources are first-class pages**, not footnotes.
6. **Internal links are part of the product.** Median 21 per page.
7. **Programmatic pages are built from a template with real content**, not spun text.

### What not to copy

1. **Thin high-trust pages.** Andra’s hedge-fund data pages are the weakest content on the site. Do not ship a “fund data” surface without methodology, definitions, disclosures and a clear “what this is not.”
2. **Sparse structured data.** A 3.7% coverage rate is not a model to follow.
3. **Missing H1/H2 on hub pages.** Every public page should have exactly one H1 and a logical H2 outline.
4. **Unbounded HTML size.** Set a page-weight budget and split large embedded datasets.
5. **A global-availability implication.** Andra is a publisher, so market coverage is editorial. TradingBible has financial-product ambitions; “all markets” must remain a direction, not an availability claim.

---

## 6. TradingBible gap analysis

Measured against the current public site:

| Dimension | Andra | TradingBible today | Gap / action |
|---|---|---|---|
| Indexable public pages | 2,480 | 14 in `sitemap.xml` | Large distribution gap. Build a sourced public content layer before chasing volume. |
| Programmatic company/market pages | 2,094 company pages | App-only market surfaces | Expose a public markets atlas with delayed/labelled data and clear “open terminal” CTAs. |
| Editorial depth | Median 912 words | Marketing pages, not research pages | Add methodology, sources, explainers and instrument/strategy pages with real citations. |
| Structured data | 3.7% | Minimal | Add `Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList`, `Article` and `Dataset` where truthful. |
| Source layer | Methodology + sources pages | New `/methodology` page | Keep expanding: source register, correction log, data-status labels. |
| Design system | One strong metaphor, restrained | Premium but multi-surface | Adopt a public “on the record” narrative and reuse it across marketing, research, academy and fund pages. |
| Product depth | Research publisher | Terminal, journal, risk, portfolio, fund workspace, wallet, academy | TradingBible wins on product depth; expose it publicly without faking live data. |
| Fund-data honesty | Thin, no methodology | Public hedge-fund comparison + fund-build register | TradingBible can be the more rigorous fund-data publisher. |
| Performance | Lean static HTML | React SPA with route splitting | Keep route budgets; measure public LCP/CLS; avoid embedding large JSON in HTML. |
| Accessibility | Mostly sound; some heading gaps | Not yet measured at Andra scale | Add automated heading/landmark/contrast checks to the public audit. |

### The honest conclusion

Andra is better than TradingBible at **public distribution, editorial consistency and content volume**. TradingBible is better at **product depth, operating workflows and financial-product ambition**. The correct strategy is not to imitate Andra page-for-page. It is to combine Andra’s public discipline with TradingBible’s product depth:

- A public **markets atlas** with labelled, sourced data.
- A public **research and methodology layer** with citations and corrections.
- A public **academy and guides system** with real internal linking.
- A public **fund and financial-status layer** that states what is not live.
- Structured data and heading discipline everywhere.

---

## 7. What was implemented from this scan

The scan directly informed the following changes in this workstream:

1. **`/methodology`** — a public research and data-standards page covering the four data labels (live, delayed, illustrative, proposed), the source hierarchy, coverage status, non-claims and correction rules.
2. **Portal depth** — the fund workspace now has 15 sections, including a 56-item fund-build register, nine live gates, an LP preview, and a browser-local audit trail.
3. **Honest public portal copy** — the `/hedge-funds` page now names the fund-build register, LP preview and audit trail, and states that the portal is a pre-launch construction workspace, not a live fund.
4. **All-markets language** — the Mastercard blueprint and `/financial` page now record the board direction as “all markets, sequenced by licensing readiness,” with no market described as live.
5. **Metadata discipline** — the new page has a single H1, a logical H2 outline, a sitemap entry and an `llms.txt` entry.

---

## 8. Recommended public-site backlog

### P0 — trust and crawlability

- Add JSON-LD to all public pages: `Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList`, `Article`.
- Enforce one H1 and a non-empty H2 outline on every public page.
- Add a public correction log to `/methodology`.
- Add an automated public audit for headings, canonical, title, description, contrast and overflow.
- Keep the sitemap and `llms.txt` generated from the route manifest, not hand-maintained.

### P1 — distribution

- Build `/markets` as a public atlas of asset classes, exchanges, sessions and sample instruments, with delayed/reference labels and terminal CTAs.
- Build programmatic instrument pages only where a real data source and a real explanation exist. No thin pages.
- Add `/research` and `/research/:slug` for public notes with citations.
- Add `/guides/:slug` and academy landing pages to the sitemap with internal links.
- Add breadcrumb navigation and `BreadcrumbList` schema.

### P2 — authority

- Publish a data-source register with provider, delay, coverage and status.
- Publish “what this is not” blocks on every financial surface.
- Add a public changelog for material claims.
- Add author/reviewer attribution to research pages.
- Add `Dataset` schema only where a downloadable, documented dataset exists.

### P3 — experience

- Define a public “on the record” narrative and apply it to homepage, terminal, journal, academy and fund pages.
- Set page-weight budgets and split large embedded datasets.
- Run Lighthouse and accessibility audits on the public routes at desktop and mobile.
- Add reduced-motion and keyboard-navigation checks to the release gate.

### Implementation status — 3 December 2026 (UTC)

| Backlog item | Status | Evidence |
|---|---|---|
| P0 — JSON-LD on public pages | Implemented | `StructuredData.jsx` emits WebPage, BreadcrumbList, FAQPage, Dataset and Article graphs; the 72-route audit requires the relevant types. |
| P0 — One H1 and H2 outline | Implemented | The audit found and corrected the duplicate mobile H1, the FAQ/pricing gaps, the public-terminal H2 and the TBC/chain subpage outline. All 72 generated routes pass in light and dark. |
| P0 — Correction log | Implemented | `/changelog` and the `/methodology` correction section carry 8 dated entries with change and reason. |
| P0 — Automated public audit | Implemented | `npm run audit:public` covers all generated routes at mobile/desktop, light/dark: title, description, canonical, headings, schema, body text, overflow, contrast, reduced motion and keyboard focus. The production run passed **72 routes × 2 themes** with 0 failures; transient network/rate-limit console entries were not page errors. |
| P0 — Generated sitemap and `llms.txt` | Implemented | Both are generated from `publicRoutes.js`; 72 URLs/entries. `/leaderboard` is intentionally excluded as an authenticated app surface. |
| P1 — `/markets` atlas | Implemented | Five traded groups plus digital-asset and listed-equity reference coverage; no prices; Dataset schema. |
| P1 — Programmatic instrument pages | Not built deliberately | No real per-instrument data source and no unique explanation exist yet. Linking every symbol would create thin pages, which this report advised against. |
| P1 — `/research` and detail pages | Implemented | Four notes with sources, author, review status, breadcrumbs and Article schema. |
| P1 — `/guides/:slug` and academy landing pages | Partly implemented | The `/guides` hub and ten real feature detail pages are in the generated sitemap with internal links. Separate `/guides/:slug` pages were not created because the six guide steps are short instructions, not distinct documents; repeating them would be thin content. |
| P1 — Breadcrumb navigation and schema | Implemented | Shared breadcrumbs in `PublicSiteShell`; BreadcrumbList on every non-home public route. |
| P2 — Data-source register | Implemented | `/data-sources` with 8 sources, 5 rules, delay/fallback/coverage fields. |
| P2 — “What this is not” blocks | Implemented | Present on financial, fund, markets, research, data-source and methodology surfaces. |
| P2 — Public changelog | Implemented | `/changelog` plus methodology corrections. |
| P2 — Author/reviewer attribution | Implemented | Every research note names an author and states `No external reviewer appointed`. |
| P2 — Dataset schema | Implemented | `/markets` exposes a documented `/markets.json` dataset; no schema is attached where no downloadable dataset exists. |
| P3 — “On the record” narrative | Implemented for the public trust layer | Record-first language is now on the home, terminal, journal, feature, markets, research, fund and methodology surfaces. |
| P3 — Page-weight budgets and split datasets | Not yet completed | The main bundle remains about 711 KB (217 KB gzip); `markets.json` is a separate fetch. A formal budget gate is still a follow-up. |
| P3 — Lighthouse and accessibility audits | Partly implemented | A custom Playwright audit covers headings, canonical, schema, contrast, overflow, reduced motion and keyboard focus. Lighthouse has not been run in this pass. |
| P3 — Reduced-motion and keyboard checks in the release gate | Implemented in the public audit | The audit runs with `reducedMotion: 'reduce'`, rejects infinite CSS animations and checks that Tab reaches an interactive element. |

---

## 9. Method notes and limitations

- The crawl measured server-rendered HTML, not the fully hydrated visual page. Word counts and heading counts therefore reflect the initial document, not client-rendered widgets.
- Response times are single-run measurements from one location and are indicative, not a performance benchmark.
- The scan did not access authenticated areas, submit forms or create accounts.
- Structured-data coverage was measured from JSON-LD present in the initial HTML.
- The review is a point-in-time snapshot. Andra may change after 2 December 2026.
- No Andra copy, design asset or dataset was reused in TradingBible.

---

*Prepared for the TradingBible public-site and fund-portal workstream. Raw scan data remains in `.tmp/andra-scan.jsonl`; the sitemap inventory is `.tmp/andra-sitemap.xml`.*
