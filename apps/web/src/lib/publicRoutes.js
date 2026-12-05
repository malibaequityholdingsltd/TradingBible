import { RESEARCH_NOTES } from './researchNotes.js';

// Single source of truth for public route metadata, sitemap output, llms.txt
// and the per-page structured-data graph. Keep this file free of React and
// browser APIs so the build script can import it in Node.
export const SITE_URL = 'https://tradingbible.app';
const UPDATED = '2026-12-03';

function route(path, label, title, description, options = {}) {
  return {
    path,
    label,
    title,
    description,
    type: 'website',
    changefreq: 'monthly',
    priority: 0.7,
    lastmod: UPDATED,
    parent: '/',
    sitemap: true,
    llms: true,
    ...options,
  };
}

const FEATURE_ROUTES = [
  ['trading-journal', 'Trading journal', 'Trading journal · Broker-synced record · TradingBible', 'A journal that imports live fills from a read-only broker connection, keeps the thesis and decision attached, and turns the record into analytics and review.'],
  ['si-coach', 'SI Coach', 'SI Coach · Review grounded in your record · TradingBible', 'SI reviews synced trades, finds repeated mistakes and turns the record into one next action. It is context, not a signal.'],
  ['broker-integrations', 'Broker integrations', 'Broker integrations · Read-only sync · TradingBible', 'Connect a supported live broker with read-only credentials. Balances, positions and fills are imported; orders, withdrawals and account changes are not.'],
  ['market-data', 'Market data', 'Market data · Five traded markets · TradingBible', 'Charts, order flow, heatmaps and market context across five traded market groups and 240+ symbols, with the feed state shown beside the data.'],
  ['performance-analytics', 'Performance analytics', 'Performance analytics · TradingBible', 'Equity, drawdown, profit factor, expectancy and discipline trends computed from synced trades, with the source record kept attached.'],
  ['trading-overview', 'Trading overview', 'Trading overview · TradingBible', 'Terminal Pro, watchlists, order flow, heatmaps and TV in one connected desk. Market context sits beside the journal, not in place of it.'],
  ['broker-connections', 'Broker connections', 'Broker connections · Read-only permissions · TradingBible', 'Every broker connection is scoped, documented and revocable. TradingBible reads balances, positions and fills; it does not place orders or move funds.'],
  ['strategy-analysis', 'Strategy analysis', 'Strategy analysis · TradingBible', 'Tag setups, group trades into playbooks and compare expectancy across sessions. A hunch becomes a rule you can test.'],
  ['risk-management', 'Risk management', 'Risk management · TradingBible', 'Size the position, define the stop, check exposure and get alerted before the plan breaks. Risk tools built into the journal.'],
  ['trade-history', 'Trade history', 'Trade history · TradingBible', 'Every synced fill, note and review in one searchable history, with filters, exports and the source record attached.'],
];

const TBC_PAGES = [
  ['', 'TBC', 'TBC · Proposed token', 'TBC is proposed. No token sale, listing, approval or live token exists.'],
  ['/whitepaper', 'Whitepaper', 'TBC whitepaper · Proposed', 'The proposed TBC whitepaper and the status of the network, token and disclosures. Nothing is live.'],
  ['/roadmap', 'Roadmap', 'TBC roadmap · Proposed', 'The proposed TBC roadmap and the gates that remain open. A roadmap is not a live network.'],
  ['/tokenomics', 'Tokenomics', 'TBC tokenomics · Proposed', 'Proposed supply, allocation and utility. No token is issued, sold or listed.'],
  ['/utility', 'Utility', 'TBC utility · Proposed', 'The proposed utility of TBC and the boundary between the token, equity and platform access.'],
  ['/risks', 'Risks', 'TBC risks · Proposed', 'The principal risks of a proposed token, including regulatory, market, custody and execution risk.'],
  ['/documents', 'Documents', 'TBC documents · Proposed', 'Public TBC documents and their status. No offering document is qualified or open.'],
  ['/purchases', 'Purchases', 'TBC purchases · Not live', 'TBC purchases are not live. No sale, payment, allocation or claim is open.'],
  ['/eligibility', 'Eligibility', 'TBC eligibility · Not live', 'Eligibility rules for a proposed token. No jurisdiction or investor is approved today.'],
  ['/compliance', 'Compliance', 'TBC compliance · Proposed', 'The proposed compliance approach and the approvals that do not yet exist.'],
  ['/separation', 'Separation', 'TBC separation · Proposed', 'TBC and TB equity are separate instruments with separate supply, ownership and risk.'],
  ['/faqs', 'FAQs', 'TBC FAQs · Proposed', 'Answers about the proposed TBC token, its status and the limits of the current record.'],
];

const CHAIN_PAGES = [
  ['', 'Chain', 'TBC chain · Proposed infrastructure', 'The proposed TBC chain and its published status. No live network is claimed.'],
  ['/explorer', 'Explorer', 'TBC explorer · Proposed', 'The proposed chain explorer. No live network, block or transaction is claimed.'],
  ['/validators', 'Validators', 'TBC validators · Proposed', 'The proposed validator model and the operators that do not yet exist.'],
  ['/governance', 'Governance', 'TBC governance · Proposed', 'The proposed governance model, its open questions and the approvals that remain.'],
];

const INVESTOR_PAGES = [
  ['', 'Investor relations', 'Investor relations · TradingBible Holdings. Inc.', 'The public company record for TradingBible Holdings. Inc.: formation, governance, financial status and the limits of what is published.'],
  ['/financials', 'Financials', 'Financials · TradingBible Holdings. Inc.', 'Published company financial status and the items that remain unavailable. No audited financial statements are claimed.'],
  ['/governance', 'Governance', 'Governance · TradingBible Holdings. Inc.', 'The company record, board roles, policies and the open seats that are hiring priorities, not appointments.'],
  ['/ipo', 'IPO readiness', 'IPO readiness · TradingBible Holdings. Inc.', 'The company is private and pre-IPO. TB is a proposed future ticker, not a listed security.'],
  ['/news', 'News', 'Investor news · TradingBible Holdings. Inc.', 'Company updates and material notices. No public offering or share price is claimed.'],
  ['/documents', 'Documents', 'Investor documents · TradingBible Holdings. Inc.', 'The public company document index and the records that remain private or unavailable.'],
  ['/contact', 'Contact', 'Investor contact · TradingBible Holdings. Inc.', 'Contact the company for investor relations, governance and public-record questions.'],
];

const featureRoutes = FEATURE_ROUTES.map(([slug, label, title, description]) => route(
  `/features/${slug}`,
  label,
  title,
  description,
  { parent: '/features', priority: 0.65 },
));

const researchRoutes = RESEARCH_NOTES.map((note) => route(
  `/research/${note.slug}`,
  note.navLabel || note.title,
  `${note.title} · TradingBible Research`,
  note.summary,
  { parent: '/research', type: 'article', priority: 0.65, lastmod: note.date },
));

export const PUBLIC_ROUTES = [
  route('/', 'Home', 'TradingBible · Trading journal, charting terminal and Academy', 'TradingBible is a trading journal, charting terminal, risk book and Academy. Platform access is live; fund, card and financial-product surfaces are labelled proposed or unavailable until approvals exist.', { parent: null, changefreq: 'daily', priority: 1.0 }),
  route('/pricing', 'Pricing', 'Pricing · TradingBible', 'Compare TradingBible plans for individual traders, teams, schools and funds. Prices and inclusions are shown before checkout.', { changefreq: 'daily', priority: 0.9 }),
  route('/terminal', 'Terminal', 'Public terminal · TradingBible', 'The public terminal redirects to the guest terminal. No account is required to inspect the chart and market context.', { canonical: '/app/terminal', sitemap: false, llms: false }),
  route('/app/terminal', 'Public terminal', 'Public terminal · TradingBible', 'A read-only public terminal with charts, order flow, heatmaps and market context. No account is required; no trading or fund access is provided.', { priority: 0.9 }),
  route('/features', 'Platform features', 'Platform features · TradingBible', 'The terminal, journal, risk book, analytics, broker sync, Academy and fund operating record. Each page explains one part of the loop without inventing data.', { priority: 0.9 }),
  ...featureRoutes,
  route('/community', 'Community', 'Community · TradingBible', 'The TradingBible community and its moderation standards. Process, reviews and lessons; no signal room or fake P&L.', { priority: 0.7 }),
  route('/about', 'About', 'About TradingBible · Company, record and disclosures', 'TradingBible Holdings. Inc. is a Delaware company. Read the company record, product scope, team and the disclosures that limit what is live.', { priority: 0.9 }),
  route('/team', 'Team', 'Team · TradingBible', 'The people and functions behind TradingBible. Only documented roles are named; open seats are hiring priorities, not appointments.', { priority: 0.7 }),
  route('/programs', 'Programs', 'Programs · TradingBible', 'TradingBible programs for traders, schools, teams and funds. Two structured stages with written rails.', { priority: 0.8 }),
  route('/affiliates', 'Affiliates', 'Affiliates · TradingBible', 'The TradingBible affiliate programme and its disclosure rules. No referral link promises a trading return.', { priority: 0.6 }),
  route('/launch', 'Launch', 'Launch · TradingBible', 'TradingBible launch status and what is live today. A launch date is not a claim that every product is available.', { priority: 0.7 }),
  route('/hedge-funds', 'Hedge funds', 'TradingBible for hedge funds · Platform live, fund proposed', 'A terminal, journal, risk book and research desk for funds. The platform is live. TradingBible Capital is proposed, with no fund vehicle, AUM, track record or investor offering.', { priority: 0.9 }),
  route('/methodology', 'Methodology', 'Methodology · Data labels, sources and corrections', 'How TradingBible labels verified, sourced, estimated and unavailable data; the source hierarchy; coverage limits; non-claims; and the correction process.', { priority: 0.8 }),
  route('/markets', 'Markets atlas', 'Markets atlas · Five traded markets · TradingBible', 'A reference atlas of the five traded market groups, their sessions, example instruments and the feed status behind each surface. No live prices are displayed.', { priority: 0.9 }),
  route('/markets/screener', 'Screener', 'Screener · Stocks, ETFs, crypto, DEX and bonds · TradingBible', 'Filter stocks, ETFs, crypto, CEX pairs, DEX pairs and bond ETFs by price, move, size, volume and liquidity. Each universe names its public provider and delay.', { parent: '/markets', priority: 0.85 }),
  route('/markets/heatmaps', 'Heatmaps', 'Heatmaps · Cross-asset market map · TradingBible', 'A cross-asset heatmap for crypto, forex, commodities, sectors and large-cap stocks. Click a bubble to inspect the instrument and open its chart.', { parent: '/markets', priority: 0.8 }),
  route('/markets/calendars', 'Calendars', 'Calendars · Economic, earnings, dividends and IPOs · TradingBible', 'Economic releases, earnings, ex-dividend dates and IPO filings in one calendar surface, with the provider and delay shown on every tab.', { parent: '/markets', priority: 0.85 }),
  route('/markets/news', 'News flow', 'News flow · Source-labelled market headlines · TradingBible', 'A deduplicated headline stream across indices, tech, crypto, commodities, FX and rates. Headlines are tagged by the symbol feed that returned them.', { parent: '/markets', priority: 0.8 }),
  route('/markets/portfolios', 'Portfolios', 'Portfolios · Browser-local position ledger · TradingBible', 'Track holdings, average cost, market value and realised/unrealised P&L in a browser-local ledger. No broker connection or server portfolio is created.', { parent: '/markets', priority: 0.75 }),
  route('/markets/yield-curves', 'Yield curves', 'Yield curves · US Treasury curve and spreads · TradingBible', 'The US Treasury daily par yield curve, 2s10s and 3m10y spreads, and recent history from the public Treasury feed.', { parent: '/markets', priority: 0.8 }),
  route('/markets/options', 'Options', 'Options · Delayed chain and payoff lab · TradingBible', 'A delayed US options chain with implied volatility, Black-Scholes Greeks and a multi-leg payoff lab. Analysis only; no order routing.', { parent: '/markets', priority: 0.8 }),
  route('/markets/macro', 'Macro map', 'Macro map · World Bank country data · TradingBible', 'Compare growth, inflation, unemployment, government debt, GDP per capita and population across major economies from annual World Bank observations.', { parent: '/markets', priority: 0.75 }),
  route('/pine', 'Pine Lab', 'Pine Lab · Pine-like indicator sandbox · TradingBible', 'Write and run a safe Pine-like subset against real OHLC candles. PineLite supports series math, ta.* indicators, plot, hline and plotshape; it is not full Pine Script.', { parent: '/markets', priority: 0.7 }),
  route('/mcp', 'MCP server', 'MCP server · Read-only market tools for agents · TradingBible', 'A stdio MCP server that exposes public quotes, candles, screener, news, calendars, Treasury curves, options chains and World Bank macro data as read-only tools.', { parent: '/markets', priority: 0.65 }),
  route('/research', 'Research', 'Research · TradingBible', 'Public research notes on market structure, risk, data standards and the limits of performance claims. Sources and review status are shown.', { priority: 0.8 }),
  ...researchRoutes,
  route('/data-sources', 'Data sources', 'Data sources · TradingBible', 'The public register of market-data, broker-sync, calendar and fund-data sources, including delay, status and the fallback labels used when a feed fails.', { priority: 0.8 }),
  route('/changelog', 'Changelog', 'Public changelog · TradingBible', 'Material corrections to public claims, with the date, the change and the reason. A correction is recorded, not silently rewritten.', { priority: 0.7 }),
  route('/fund', 'TradingBible Capital', 'TradingBible Capital · Proposed fund', 'TradingBible Capital is proposed. No fund vehicle, outside capital, AUM, track record or investor offering exists.', { priority: 0.8 }),
  route('/financial', 'Financial services', 'Financial services · Status and licensing', 'The honest status of TradingBible financial services: all-markets direction, licensing readiness, card programme, fund and the gates that remain closed.', { priority: 0.8 }),
  route('/fundraising', 'Fundraising status', 'Fundraising status · TradingBible', 'TradingBible fundraising status. No public securities offering is open. TB is a proposed future ticker and is not publicly traded.', { priority: 0.8 }),
  route('/guides', 'Guides', 'Guides · TradingBible', 'Practical TradingBible guides for the terminal, journal and risk process. A repeatable start-to-review loop, not a shortcut around risk.', { priority: 0.7 }),
  route('/webinars', 'Webinars', 'Webinars · TradingBible', 'TradingBible webinars and recorded sessions. Working sessions on process, risk and the record; no trade calls.', { priority: 0.6 }),
  route('/academy', 'Academy', 'Academy · TradingBible', 'Structured trading education across 17 paths, 76 courses and 347 lessons. Education, not signals or profit claims.', { priority: 0.8 }),
  route('/blog', 'Blog', 'Blog · TradingBible', 'Research, product notes and market education from TradingBible. Short essays on journaling, risk, broker permissions and AI review.', { priority: 0.7 }),
  route('/careers', 'Careers', 'Careers · TradingBible', 'Open roles and how TradingBible hires. Open seats are hiring priorities, not current appointments.', { priority: 0.7 }),
  route('/contact', 'Contact', 'Contact · TradingBible', 'Contact TradingBible for product, billing, security, legal and investor enquiries.', { priority: 0.7 }),
  route('/terms', 'Terms', 'Terms of Service · TradingBible', 'The binding terms for using TradingBible, including eligibility, risk, broker connections, third-party notices and contact details.', { priority: 0.8 }),
  route('/privacy', 'Privacy', 'Privacy Policy · TradingBible', 'How TradingBible collects, uses, stores and protects personal data, and the rights available to you.', { priority: 0.8 }),
  route('/policy', 'Privacy', 'Privacy Policy · TradingBible', 'How TradingBible collects, uses, stores and protects personal data, and the rights available to you.', { canonical: '/privacy', sitemap: false, llms: false }),
  route('/cookies', 'Cookies', 'Cookie Policy · TradingBible', 'How TradingBible uses essential cookies, preference storage, analytics and third-party services.', { priority: 0.7 }),
  route('/risk', 'Risk', 'Risk Disclosure · TradingBible', 'Principal trading, leverage, crypto, broker-data, technology and fund risks. TradingBible does not provide investment advice.', { priority: 0.8 }),
  route('/refund', 'Refund', 'Refund Policy · TradingBible', 'TradingBible subscription, cancellation and refund terms.', { priority: 0.7 }),
  route('/faq', 'FAQ', 'FAQ · TradingBible', 'Answers about TradingBible accounts, broker connections, plans, the terminal, Academy and fund status.', { priority: 0.8 }),
  route('/security', 'Security', 'Security · TradingBible', 'TradingBible security model, data handling, access controls and responsible disclosure.', { priority: 0.8 }),
  ...TBC_PAGES.map(([suffix, label, title, description]) => route(
    `/tbc${suffix}`,
    label,
    title,
    description,
    { parent: suffix ? '/tbc' : '/', priority: suffix ? 0.6 : 0.8 },
  )),
  ...CHAIN_PAGES.map(([suffix, label, title, description]) => route(
    `/chain${suffix}`,
    label,
    title,
    description,
    { parent: suffix ? '/chain' : '/', priority: suffix ? 0.6 : 0.7 },
  )),
  route('/developers/tbc', 'TBC developers', 'TBC developers · Proposed infrastructure', 'The proposed TBC developer surface and the status of the network. No live network or production API is claimed.', { priority: 0.6 }),
  route('/stock/TB', 'TB stock', 'TB stock record · Proposed ticker', 'TB is a proposed future ticker. It is not reserved, listed, priced or approved. The page records the company status and the limits of the public record.', { priority: 0.7 }),
  route('/stock/TB/documents', 'TB stock documents', 'TB stock documents · TradingBible Holdings. Inc.', 'The public TB stock document index and the records that remain private or unavailable.', { parent: '/stock/TB', priority: 0.6 }),
  ...INVESTOR_PAGES.map(([suffix, label, title, description]) => route(
    `/investors${suffix}`,
    label,
    title,
    description,
    { parent: suffix ? '/investors' : '/', priority: suffix ? 0.65 : 0.8 },
  )),
  route('/leaderboard', 'Leaderboard', 'Leaderboard · TradingBible', 'The public TradingBible leaderboard. Rankings are not an investment offering or a promise of returns.', { priority: 0.5, sitemap: false, llms: false }),
  route('/login', 'Sign in', 'Sign in · TradingBible', 'Sign in to your TradingBible account to open the terminal, journal, Academy and connected workspace.', { sitemap: false, llms: false }),
  route('/signup', 'Create account', 'Create account · TradingBible', 'Create a TradingBible account. Public signup may be paused while delivery and controls are completed.', { sitemap: false, llms: false }),
  route('/reset', 'Reset password', 'Reset password · TradingBible', 'Reset your TradingBible password by email. If the email does not arrive, check spam or contact support.', { sitemap: false, llms: false }),
];

const ROUTE_BY_PATH = new Map(PUBLIC_ROUTES.map((item) => [item.path, item]));

export const PRIVATE_PREFIXES = ['/app', '/admin', '/staff', '/student', '/hedge-funds/portal', '/investors/shareholders'];
const PUBLIC_APP_PATHS = new Set(['/app/terminal']);

export function isPrivatePath(pathname = '/') {
  const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (PUBLIC_APP_PATHS.has(clean)) return false;
  return PRIVATE_PREFIXES.some((root) => clean === root || clean.startsWith(`${root}/`));
}

export function getPublicRoute(pathname = '/') {
  const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  return ROUTE_BY_PATH.get(clean) || null;
}

export function getBreadcrumbs(route) {
  if (!route || route.path === '/') return [];
  const crumbs = [];
  const seen = new Set();
  let current = route;
  while (current && !seen.has(current.path)) {
    seen.add(current.path);
    crumbs.unshift({ label: current.label, path: current.path });
    current = current.parent ? ROUTE_BY_PATH.get(current.parent) : null;
  }
  if (!crumbs.some((item) => item.path === '/')) {
    crumbs.unshift({ label: 'Home', path: '/' });
  }
  return crumbs;
}

export function getSitemapRoutes() {
  return PUBLIC_ROUTES.filter((item) => item.sitemap !== false);
}

export function getLlmsRoutes() {
  return PUBLIC_ROUTES.filter((item) => item.llms !== false);
}
