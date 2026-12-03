// Public product and fund-status data for the hedge-fund audience page.
// The fund is proposed. Nothing here is an AUM, return, track-record or
// fund-vehicle claim.

export const HERO_STATS = [
  { label: 'Platform', value: 'Live' },
  { label: 'Fund vehicle', value: 'Not formed' },
  { label: 'Live gates cleared', value: '0 / 9' },
  { label: 'AUM', value: 'Not applicable' },
];

export const FUND_RECORD_STEPS = [
  { time: '07:10', title: 'Pre-trade', body: 'Mandate, exposure and event checks before the order exists.', icon: 'ShieldCheck' },
  { time: '09:31', title: 'Execution', body: 'The broker fill is recorded against the connected account.', icon: 'Terminal' },
  { time: '13:05', title: 'Journal', body: 'Thesis, risk, screenshot and decision attach to the same record.', icon: 'BookOpen' },
  { time: '16:10', title: 'Risk review', body: 'Exposure, concentration and drawdown read from the same book.', icon: 'Gauge' },
  { time: '18:00', title: 'Review', body: 'What worked, what did not, and the one change for tomorrow.', icon: 'Sparkles' },
];

export const DESK_SNAPSHOT = [
  { label: 'Platform', value: 'Live', tone: 'green' },
  { label: 'Fund vehicle', value: 'Not formed', tone: 'amber' },
  { label: 'AUM', value: 'Not applicable', tone: 'muted' },
  { label: 'Track record', value: 'None', tone: 'muted' },
];

export const TRADINGBIBLE_EDGE = [
  {
    title: 'Broker-connected terminal',
    icon: 'Terminal',
    status: 'Available',
    body: 'Charts, order flow, watchlists and live-account context in one desk. Demo accounts are blocked.',
  },
  {
    title: 'Decision journal',
    icon: 'BookOpen',
    status: 'Available',
    body: 'Thesis, fills, screenshots, notes and outcome stay attached to the same trade record.',
  },
  {
    title: 'Risk book',
    icon: 'ShieldCheck',
    status: 'Available',
    body: 'Exposure, concentration, drawdown and pre-trade checks sit beside the positions they describe.',
  },
  {
    title: 'Performance analytics',
    icon: 'BarChart3',
    status: 'Available',
    body: 'Win rate, expectancy, drawdown and attribution built from the member’s own fills.',
  },
  {
    title: 'SI coach',
    icon: 'Sparkles',
    status: 'Available',
    body: 'A review partner that reads the journal and asks what the record does not answer.',
  },
  {
    title: 'Funded desk',
    icon: 'Briefcase',
    status: 'Available',
    body: 'Separate evaluation and prop-desk products. Not a hedge fund, pooled vehicle or fund interest.',
  },
  {
    title: 'Academy 2.0',
    icon: 'GraduationCap',
    status: 'Available',
    body: 'Seventeen programmes including Fund & Hedge Fund Management, with tutor support and certificates.',
  },
  {
    title: 'API & white-label',
    icon: 'Code2',
    status: 'Pilot',
    body: 'Scoped institutional access. No open public API tier or white-label deployment is sold today.',
  },
];

export const SHARED_GAPS = [
  {
    title: 'Fund vehicle',
    icon: 'Building2',
    body: 'No LP/GP, feeder, master fund, series or collective investment vehicle has been formed for TradingBible Capital.',
  },
  {
    title: 'AUM',
    icon: 'Wallet',
    body: 'No assets under management are claimed. There is no pool of outside capital to measure.',
  },
  {
    title: 'Audited track record',
    icon: 'FileCheck2',
    body: 'No audited return series, Sharpe, drawdown or attribution is published. A backtest is not a track record.',
  },
  {
    title: 'Prime broker & custody',
    icon: 'Landmark',
    body: 'No prime-brokerage, custody, segregation or reconciliation arrangement is in place.',
  },
  {
    title: 'Fund administrator & NAV',
    icon: 'Scale',
    body: 'No independent administrator, NAV, capital-account or investor-register process is live.',
  },
  {
    title: 'Adviser registration or exemption',
    icon: 'ShieldCheck',
    body: 'No investment-adviser registration or exemption has been confirmed for a fund business.',
  },
  {
    title: 'Investor offering',
    icon: 'Lock',
    body: 'No subscription, capital call, allocation or investor portal is open. Nothing on this page is an offering.',
  },
  {
    title: 'Independent audit',
    icon: 'FileCheck2',
    body: 'No audit engagement or audited financial statements exist for a fund vehicle.',
  },
];

export const FUND_STACK = {
  live: [
    { title: 'Market data & charts', body: 'Multi-asset charts, watchlists, heatmaps and calendar.' },
    { title: 'Broker connectivity', body: 'Read-only live-account sync; demo accounts are blocked.' },
    { title: 'Terminal & order flow', body: 'Execution context and order-flow views in one desk.' },
    { title: 'Journal & decision record', body: 'Thesis, fills, screenshots, notes and outcome.' },
    { title: 'Risk & exposure', body: 'Position limits, concentration and drawdown context.' },
    { title: 'Analytics & reports', body: 'Performance read from the member’s own record.' },
    { title: 'SI coach', body: 'Review prompts grounded in the journal.' },
    { title: 'Academy 2.0', body: 'Seventeen programmes and a fund-management path.' },
  ],
  pilot: [
    { title: 'Institutional API', body: 'Scoped access; no open public tier is sold today.' },
    { title: 'White-label deployment', body: 'Scoped after security, brand and support review.' },
    { title: 'Compliance & AML design', body: 'Designed for a future fund stack; not adopted for a fund.' },
    { title: 'Investor reporting design', body: 'Report templates are design work, not a live NAV process.' },
  ],
  partner: [
    { title: 'Fund administration & NAV', body: 'Independent administrator required.' },
    { title: 'Prime brokerage & custody', body: 'Segregated custody and reconciliation required.' },
    { title: 'Audit', body: 'Independent audit required before any performance claim.' },
    { title: 'Fund vehicle & counsel', body: 'Separate entity, jurisdiction and securities counsel required.' },
  ],
};

export const DAY_IN_THE_LIFE = [
  {
    time: 'Pre-market',
    title: 'Set the risk budget',
    body: 'Review overnight moves, event risk and the exposure you are allowed to carry into the session.',
    icon: 'ShieldCheck',
  },
  {
    time: 'Open',
    title: 'Execute with context',
    body: 'The chart, order flow, watchlist and broker account sit in the same terminal. No demo P&L.',
    icon: 'Terminal',
  },
  {
    time: 'During',
    title: 'Record the decision',
    body: 'Attach the thesis, the invalidation level and the reason. The fill and the note stay together.',
    icon: 'BookOpen',
  },
  {
    time: 'Close',
    title: 'Review the book',
    body: 'Exposure, concentration and drawdown are read against the same record, not a separate spreadsheet.',
    icon: 'Gauge',
  },
  {
    time: 'After',
    title: 'Write the next question',
    body: 'The SI coach and analytics turn the day into one testable change for tomorrow.',
    icon: 'Sparkles',
  },
];

export const DUE_DILIGENCE = [
  {
    title: 'Security & access',
    body: 'Account controls, session handling and a published security route. Report a vulnerability without sending live credentials.',
    status: 'Evidence available',
  },
  {
    title: 'Data provenance',
    body: 'Every market, broker and journal field should name its source, timestamp and transformation.',
    status: 'Per-feed review',
  },
  {
    title: 'Audit trail',
    body: 'Who changed a record, when, and what the previous value was. A fund cannot run on screenshots alone.',
    status: 'Platform design',
  },
  {
    title: 'Broker permissions',
    body: 'Read-only versus execution scope, revocation and account-level separation must be explicit.',
    status: 'Live-account policy',
  },
  {
    title: 'Export & retention',
    body: 'A fund needs its record to leave the platform in a usable format and survive a vendor change.',
    status: 'Export path',
  },
  {
    title: 'Model risk',
    body: 'SI output is a review aid, not an order router or a return promise. Prompts and limits must be documented.',
    status: 'Product boundary',
  },
  {
    title: 'Fund administration',
    body: 'Independent NAV, capital accounts and investor register are partner functions, not software features.',
    status: 'Partner required',
  },
  {
    title: 'Regulatory perimeter',
    body: 'Securities, marketing, AML/KYC and investor eligibility require counsel and the applicable registration or exemption.',
    status: 'Not confirmed',
  },
];

export const COMMERCIALS = [
  {
    name: 'Individual desk',
    price: '$19.99',
    period: '/month',
    body: 'Full terminal, journal, analytics, risk tools, SI coach and Premium features for one trader.',
    cta: 'See Premium',
    to: '/pricing',
    tone: 'standard',
  },
  {
    name: 'Fund pilot',
    price: 'Scoped',
    period: '',
    body: 'A time-boxed pilot for a fund team: desk access, data review, export path and a named support route.',
    cta: 'Request a walkthrough',
    to: '/contact',
    tone: 'featured',
  },
  {
    name: 'API & white-label',
    price: 'Scoped',
    period: '',
    body: 'Institutional API access or a branded deployment after security, brand and support review.',
    cta: 'Discuss the scope',
    to: '/contact',
    tone: 'standard',
  },
];

export const HEDGE_FAQ = [
  {
    q: 'Is TradingBible a hedge fund?',
    a: 'No. TradingBible is a trading platform and journal. TradingBible Capital is a proposed asset-management division; no fund vehicle, outside capital, AUM, track record or investor offering exists today.',
  },
  {
    q: 'Is this page an offering or a solicitation?',
    a: 'No. This page is product information for professional research. It is not an offer to sell, a solicitation to buy, or a recommendation to invest in any vehicle.',
  },
  {
    q: 'Does TradingBible provide alternative-data screens?',
    a: 'Not today. Ships, orbit, jets, attention, predictions, positioning, insiders and power are not integrated. Each would need a licensed feed, a methodology and a provenance record before it could appear as a TradingBible product.',
  },
  {
    q: 'What does the platform actually do today?',
    a: 'It provides a market terminal, a decision journal, portfolio risk and exposure, performance analytics, an SI review coach, a funded desk and a fund-management Academy path. Those are software products, not a fund vehicle or an investment offering.',
  },
  {
    q: 'Can a fund use TradingBible today?',
    a: 'A fund team can use the desk, journal and analytics for its own workflow. That is software use, not a fund vehicle, custody arrangement, NAV process or investor offering. Any fund-level deployment needs its own legal, compliance and operational review.',
  },
  {
    q: 'Do you provide signals, advice or managed accounts?',
    a: 'No. TradingBible does not provide personalised investment advice, trade signals or discretionary management. The SI coach reviews the member’s own record.',
  },
  {
    q: 'What would make the fund real?',
    a: 'A separate fund entity, securities counsel, adviser registration or exemption, approved fund documents, independent administration and NAV, audit, custody, prime brokerage, AML/KYC, insurance, seed capital and regulatory review. Those gates are listed on the fund status page.',
  },
];
