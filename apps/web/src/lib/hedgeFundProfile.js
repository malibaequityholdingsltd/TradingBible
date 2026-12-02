// Public comparison data for the hedge-fund audience page.
// Andra Markets is an independent markets-research publisher, not a fund.
// Every Andra item below is limited to what its public site shows. Nothing
// here is an AUM, return, track-record or fund-vehicle claim.

export const ANDRA_SOURCE = {
  name: 'Andra Markets',
  url: 'https://andramarkets.com',
  reviewed: '2 December 2026',
  note: 'Independent research publisher. The comparison is based on its public site and is not an endorsement or a claim about any private product.',
};

export const HERO_STATS = [
  { label: 'Platform', value: 'Live' },
  { label: 'Fund vehicle', value: 'Proposed' },
  { label: 'Alt-data gaps mapped', value: '8' },
  { label: 'AUM claims', value: '0' },
];

export const FUND_RECORD_STEPS = [
  { time: '07:10', title: 'Pre-trade', body: 'Mandate, exposure and event checks before the order exists.', icon: 'ShieldCheck' },
  { time: '09:31', title: 'Execution', body: 'Broker fill lands against the live account, not a demo.', icon: 'Terminal' },
  { time: '13:05', title: 'Journal', body: 'Thesis, risk, screenshot and decision attach to the same record.', icon: 'BookOpen' },
  { time: '16:10', title: 'Risk review', body: 'Exposure, concentration and drawdown read from the same book.', icon: 'Gauge' },
  { time: '18:00', title: 'Review', body: 'What worked, what did not, and the one change for tomorrow.', icon: 'Sparkles' },
];

export const DESK_SNAPSHOT = [
  { label: 'Pre-trade checks', value: '5 / 5', tone: 'green' },
  { label: 'Open risk', value: '1 budget', tone: 'gold' },
  { label: 'Record status', value: 'Linked', tone: 'blue' },
  { label: 'Fund AUM', value: 'Not shown', tone: 'muted' },
];

export const ANDRA_SECTIONS = [
  {
    id: 'markets',
    label: 'Markets',
    icon: 'LineChart',
    status: 'Covered',
    tone: 'green',
    andraTitle: 'Live markets, on one map',
    andra: [
      'TradingView-hosted charts, quotes and market overview',
      'Movers, news, heatmap and world-economy views',
      'Currency matrix and listed-share screener',
    ],
    tbTitle: 'A working terminal, not a public widget wall',
    tb: [
      'Live terminal with charts, order flow, heatmaps, watchlists and calendar',
      'Broker-connected live accounts only; demo accounts are blocked',
      'Multi-asset coverage inside the same desk as the journal',
    ],
    gap: [
      'No public TradingView widget layer',
      'No every-listed-share public screener',
      'No public world-economy map',
    ],
    verdict: 'Core market coverage exists. Andra still has the wider no-login data layer.',
  },
  {
    id: 'research',
    label: 'Research',
    icon: 'BookOpen',
    status: 'Partial',
    tone: 'amber',
    andraTitle: 'What happened and why, after every close',
    andra: [
      'Daily after-close market research',
      'A research map that organises the archive',
      'Public methodology and data-source pages',
    ],
    tbTitle: 'Research tied to the decision you actually made',
    tb: [
      'Journal analytics, weekly review and decision history',
      'SI coach that reads the record and asks the next question',
      'Academy programmes from market structure to fund management',
    ],
    gap: [
      'No daily public research archive',
      'No public research map',
      'No published market-call scorecard',
    ],
    verdict: 'We research the member record. Andra researches the whole market, publicly.',
  },
  {
    id: 'data',
    label: 'Hedge Fund Data',
    icon: 'Satellite',
    status: 'Gap',
    tone: 'red',
    andraTitle: 'Eight alternative-data screens',
    andra: [
      'Ships, orbit, jets, attention, predictions',
      'Positioning, insiders and power demand',
      'Each screen mapped to a world view',
    ],
    tbTitle: 'No alternative-data feed is live today',
    tb: [
      'Broker, market, journal and risk data are the current record',
      'No satellite, AIS, card, reader or prediction feed is integrated',
      'Any future feed needs a licence, methodology and provenance record',
    ],
    gap: [
      'No vessel-transit model',
      'No heat-detection or business-jet feed',
      'No reader-attention, prediction-market, positioning, insider or grid-demand feed',
    ],
    verdict: 'This is the clearest gap. We mark it as a gap instead of imitating the screens.',
  },
  {
    id: 'tools',
    label: 'Tools',
    icon: 'Code2',
    status: 'Partial',
    tone: 'amber',
    andraTitle: 'Twenty tools that run in the browser',
    andra: [
      'A public tools map',
      'Browser-native calculators and visualisers',
      'No install required',
    ],
    tbTitle: 'A connected desk rather than a tool drawer',
    tb: [
      'Terminal, order flow, risk tools, analytics and reports',
      'Calculators and exports inside the member workspace',
      'API documentation and user API keys',
    ],
    gap: [
      'No public 20-tool browser suite',
      'No standalone tools map',
      'No anonymous calculator layer',
    ],
    verdict: 'Different shape: Andra distributes tools; we connect tools to the trade record.',
  },
  {
    id: 'crypto',
    label: 'Crypto',
    icon: 'Network',
    status: 'Partial',
    tone: 'amber',
    andraTitle: 'Where coins trade and how networks run',
    andra: [
      'Exchange, price and bitcoin pages',
      'Derivatives, network and stablecoin/DeFi views',
      'Public crypto coverage',
    ],
    tbTitle: 'Crypto inside the multi-asset desk',
    tb: [
      'Crypto market data and charts in the terminal',
      'TBC chain explorer and proposed-token disclosures',
      'No exchange, custody or fund vehicle',
    ],
    gap: [
      'No public exchange directory',
      'No standalone derivatives or stablecoin pages',
      'No public network-health dashboard beyond TBC',
    ],
    verdict: 'Crypto trading context exists. Andra has the broader public crypto atlas.',
  },
  {
    id: 'careers',
    label: 'Careers',
    icon: 'GraduationCap',
    status: 'Partial',
    tone: 'amber',
    andraTitle: 'A map for students breaking into markets',
    andra: [
      'Interview prep and a mock interview simulator',
      'Break-into-Wall-Street guide and recruiting calendar',
      'Firm directory and application tracker',
    ],
    tbTitle: 'Academy plus a live practice desk',
    tb: [
      'Academy 2.0: 17 programmes including Fund & Hedge Fund Management',
      'SI tutor, webinars, certificates and a practice terminal',
      'Careers page for roles inside TradingBible',
    ],
    gap: [
      'No public interview simulator',
      'No recruiting calendar or firm directory',
      'No application tracker',
    ],
    verdict: 'We teach the work and give a desk. Andra maps the hiring maze.',
  },
];

export const ALT_DATA_GAPS = [
  {
    id: 'ships',
    title: 'Ships',
    icon: 'Ship',
    andra: 'Vessel transits through 28 chokepoints, 60 days',
    tb: 'Not integrated',
    note: 'Needs an AIS licence, chokepoint model and a provenance record.',
  },
  {
    id: 'orbit',
    title: 'Orbit',
    icon: 'Satellite',
    andra: 'Heat detections by region, 24 hours',
    tb: 'Not integrated',
    note: 'Needs a satellite feed, detection model and regional aggregation.',
  },
  {
    id: 'jets',
    title: 'Jets',
    icon: 'Plane',
    andra: 'Business jets by region, now',
    tb: 'Not integrated',
    note: 'Needs ADS-B coverage, aircraft classification and privacy review.',
  },
  {
    id: 'attention',
    title: 'Attention',
    icon: 'Eye',
    andra: 'Reader attention against normal, 60 days',
    tb: 'Not integrated',
    note: 'Needs a licensed attention panel and a clean baseline methodology.',
  },
  {
    id: 'predictions',
    title: 'Predictions',
    icon: 'Target',
    andra: 'Prediction-market probabilities',
    tb: 'Not integrated',
    note: 'Needs venue permissions, event mapping and resolution handling.',
  },
  {
    id: 'positioning',
    title: 'Positioning',
    icon: 'Gauge',
    andra: 'Speculators’ net position, 52 weeks',
    tb: 'Not integrated',
    note: 'Public positioning data can be mapped, but needs a lag and revision policy.',
  },
  {
    id: 'insiders',
    title: 'Insiders',
    icon: 'Users',
    andra: 'Insider net flow, 30–45 days',
    tb: 'Not integrated',
    note: 'Needs filing ingestion, issuer mapping and transaction classification.',
  },
  {
    id: 'power',
    title: 'Power',
    icon: 'Zap',
    andra: 'Lower-48 electricity demand, now',
    tb: 'Not integrated',
    note: 'Needs grid-operator data, regional mapping and demand normalisation.',
  },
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

export const CAPABILITY_MATRIX = [
  { capability: 'Public live market charts', andra: 'Yes', tb: 'Partial', note: 'TradingBible’s public terminal is narrower than Andra’s TradingView layer.' },
  { capability: 'Daily public market research', andra: 'Yes', tb: 'Not shown', note: 'TradingBible publishes product and company material, not a daily market call.' },
  { capability: 'Alternative-data screens', andra: 'Yes', tb: 'No', note: 'Eight Andra screens have no TradingBible equivalent today.' },
  { capability: 'Public browser tools', andra: 'Yes', tb: 'Partial', note: 'TradingBible tools live inside the member desk.' },
  { capability: 'Crypto market atlas', andra: 'Yes', tb: 'Partial', note: 'Crypto trades in the terminal; the public atlas is not built.' },
  { capability: 'Careers map and interview simulator', andra: 'Yes', tb: 'Partial', note: 'Academy covers the learning; the hiring map is a gap.' },
  { capability: 'Broker-connected execution', andra: 'Not shown publicly', tb: 'Yes', note: 'Live accounts only. No demo P&L.' },
  { capability: 'Trade journal and decision record', andra: 'Not shown publicly', tb: 'Yes', note: 'The core TradingBible record.' },
  { capability: 'Portfolio risk and exposure', andra: 'Not shown publicly', tb: 'Yes', note: 'Risk tools are part of the member desk.' },
  { capability: 'Performance analytics', andra: 'Not shown publicly', tb: 'Yes', note: 'Built from the member’s own fills.' },
  { capability: 'AI review coach', andra: 'Not shown publicly', tb: 'Yes', note: 'SI reads the record; it does not place trades.' },
  { capability: 'Fund & hedge fund academy', andra: 'Careers content', tb: 'Yes', note: 'One of 17 Academy programmes.' },
  { capability: 'Institutional API / white-label', andra: 'Not shown publicly', tb: 'Pilot', note: 'Scoped, not an open public product.' },
  { capability: 'Fund vehicle', andra: 'Not a fund', tb: 'Not formed', note: 'Neither site can show one.' },
  { capability: 'AUM or audited track record', andra: 'Not shown publicly', tb: 'Not available', note: 'No figure is published because no verified record exists.' },
];

export const SHARED_GAPS = [
  {
    title: 'Fund vehicle',
    icon: 'Building2',
    body: 'No LP/GP, feeder, master fund, series or collective investment vehicle has been formed for TradingBible Capital. Andra is a research publisher, not a fund.',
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
    { title: 'Broker connectivity', body: 'Live-account sync only; demo accounts are blocked.' },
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
    a: 'No. This page is product and comparison information for professional research. It is not an offer to sell, a solicitation to buy, or a recommendation to invest in any vehicle.',
  },
  {
    q: 'Does TradingBible have Andra’s alternative-data screens?',
    a: 'No. Ships, orbit, jets, attention, predictions, positioning, insiders and power are mapped as gaps. Each would need a licensed feed, a methodology and a provenance record before it could appear as a TradingBible product.',
  },
  {
    q: 'What does TradingBible have that Andra’s public site does not show?',
    a: 'Broker-connected execution context, a decision journal, portfolio risk, performance analytics, an SI review coach, a funded desk and a fund-management Academy path. Those are TradingBible products, not claims about Andra’s private business.',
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
    q: 'Why compare with Andra Markets?',
    a: 'Andra publishes a clear public map of markets, research, alternative data, tools, crypto and careers. It is a useful benchmark for what a market-research site can cover. The comparison is based only on its public pages and is reviewed on the date shown.',
  },
  {
    q: 'What would make the fund real?',
    a: 'A separate fund entity, securities counsel, adviser registration or exemption, approved fund documents, independent administration and NAV, audit, custody, prime brokerage, AML/KYC, insurance, seed capital and regulatory review. Those gates are listed on the fund status page.',
  },
];

export const COMPARISON_LEGEND = [
  { key: 'yes', label: 'Available', tone: 'green' },
  { key: 'partial', label: 'Partial', tone: 'amber' },
  { key: 'no', label: 'Not available', tone: 'red' },
  { key: 'not-shown', label: 'Not shown publicly', tone: 'muted' },
  { key: 'planned', label: 'Pilot / planned', tone: 'blue' },
];
