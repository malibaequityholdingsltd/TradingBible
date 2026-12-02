// Illustrative data for the hedge-fund operations portal.
//
// Nothing in this file is a live fund record. TradingBible Capital is a
// proposed vehicle with no fund entity, outside capital, AUM, audited track
// record or investor offering. The portal uses this dataset so every workflow
// can be inspected end to end without pretending the fund is live.

export const FUND_PROFILE = {
  legalName: 'TradingBible Capital',
  shortName: 'TBC Capital',
  code: 'TBC-01',
  strategy: 'Global macro & systematic futures',
  status: 'Proposed — demo workspace',
  vehicle: 'No fund vehicle formed',
  domicile: 'Cayman Islands (proposed)',
  baseCurrency: 'USD',
  fiscalYearEnd: '31 December',
  inception: 'Not launched',
  administrator: 'Not appointed',
  auditor: 'Not appointed',
  primeBroker: 'Not appointed',
  legalCounsel: 'Not appointed',
  compliance: 'Not appointed',
  timezone: 'America/New_York',
  reportingCadence: 'Monthly investor letter · quarterly pack · annual audited accounts',
  redemptionTerms: 'Not set — no fund vehicle',
  lockup: 'Not set',
  noticePeriod: 'Not set',
};

export const DEMO = {
  asOf: '30 Nov 2026',
  aum: 248.6,
  nav: 1068.4,
  mtd: 1.8,
  ytd: 9.4,
  itd: 14.2,
  vol: 8.7,
  sharpe: 1.34,
  maxDrawdown: -6.2,
  grossExposure: 142,
  netExposure: 38,
  cash: 12.4,
  liquidityDays: 4.2,
  var95: 2.1,
  var99: 3.4,
  beta: 0.32,
  investors: 18,
  commitments: 259,
  funded: 241.6,
  unfunded: 17.4,
  managementFee: 1.5,
  incentiveFee: 20,
  hurdle: 8,
  highWaterMark: true,
};

export const NAV_SERIES = [
  { date: 'Jan 25', value: 900.0 },
  { date: 'Feb 25', value: 912.0 },
  { date: 'Mar 25', value: 918.0 },
  { date: 'Apr 25', value: 925.0 },
  { date: 'May 25', value: 930.0 },
  { date: 'Jun 25', value: 941.0 },
  { date: 'Jul 25', value: 936.0 },
  { date: 'Aug 25', value: 948.0 },
  { date: 'Sep 25', value: 955.0 },
  { date: 'Oct 25', value: 951.0 },
  { date: 'Nov 25', value: 963.0 },
  { date: 'Dec 25', value: 972.0 },
  { date: 'Jan 26', value: 977.0 },
  { date: 'Feb 26', value: 986.0 },
  { date: 'Mar 26', value: 982.0 },
  { date: 'Apr 26', value: 997.0 },
  { date: 'May 26', value: 1009.0 },
  { date: 'Jun 26', value: 1004.0 },
  { date: 'Jul 26', value: 1021.0 },
  { date: 'Aug 26', value: 1033.0 },
  { date: 'Sep 26', value: 1028.0 },
  { date: 'Oct 26', value: 1038.0 },
  { date: 'Nov 26', value: 1049.5 },
  { date: 'Dec 26', value: 1068.4 },
];

export const ALLOCATION = [
  { label: 'Equity index futures', value: 34.2, color: '#d4af37' },
  { label: 'Rates & bonds', value: 18.4, color: '#7dd3fc' },
  { label: 'FX', value: 14.8, color: '#6ee7b7' },
  { label: 'Commodities', value: 12.1, color: '#fbbf24' },
  { label: 'Single-name equity', value: 8.1, color: '#c4b5fd' },
  { label: 'Cash & T-bills', value: 12.4, color: '#8d908d' },
];

export const POSITIONS = [
  { id: 'p1', symbol: 'ES', name: 'S&P 500 futures', assetClass: 'Equity index', side: 'Long', quantity: 42, entry: 5420, last: 5512, pnl: 193200, weight: 18.4, liquidity: 1, region: 'United States' },
  { id: 'p2', symbol: 'NQ', name: 'Nasdaq 100 futures', assetClass: 'Equity index', side: 'Long', quantity: 18, entry: 18950, last: 19420, pnl: 169200, weight: 12.1, liquidity: 1, region: 'United States' },
  { id: 'p3', symbol: 'USDJPY', name: 'US dollar / yen', assetClass: 'FX', side: 'Short', quantity: 12000000, entry: 151.2, last: 149.8, pnl: 112100, weight: 8.6, liquidity: 2, region: 'Japan' },
  { id: 'p4', symbol: 'US10Y', name: 'US 10-year note futures', assetClass: 'Rates', side: 'Short', quantity: 120, entry: 111.2, last: 110.4, pnl: 96000, weight: 7.2, liquidity: 1, region: 'United States' },
  { id: 'p5', symbol: 'XAU', name: 'Gold futures', assetClass: 'Commodities', side: 'Long', quantity: 90, entry: 2340, last: 2412, pnl: 648000, weight: 6.8, liquidity: 2, region: 'Global' },
  { id: 'p6', symbol: 'BRN', name: 'Brent crude futures', assetClass: 'Commodities', side: 'Short', quantity: 180, entry: 82.4, last: 79.1, pnl: 594000, weight: 4.9, liquidity: 2, region: 'Global' },
  { id: 'p7', symbol: 'SX5E', name: 'Euro Stoxx 50 futures', assetClass: 'Equity index', side: 'Long', quantity: 60, entry: 4820, last: 4910, pnl: 270000, weight: 4.4, liquidity: 2, region: 'Europe' },
  { id: 'p8', symbol: 'AAPL', name: 'Apple', assetClass: 'Single-name equity', side: 'Long', quantity: 8000, entry: 218.4, last: 224.1, pnl: 45600, weight: 3.6, liquidity: 1, region: 'United States' },
  { id: 'p9', symbol: 'HG', name: 'Copper futures', assetClass: 'Commodities', side: 'Long', quantity: 40, entry: 4.12, last: 4.28, pnl: 160000, weight: 3.2, liquidity: 2, region: 'Global' },
  { id: 'p10', symbol: 'EURUSD', name: 'Euro / US dollar', assetClass: 'FX', side: 'Long', quantity: 5000000, entry: 1.084, last: 1.092, pnl: 40000, weight: 2.8, liquidity: 1, region: 'Europe' },
  { id: 'p11', symbol: 'NKY', name: 'Nikkei 225 futures', assetClass: 'Equity index', side: 'Short', quantity: 12, entry: 39800, last: 39250, pnl: 33000, weight: 2.4, liquidity: 2, region: 'Japan' },
  { id: 'p12', symbol: 'TSLA', name: 'Tesla', assetClass: 'Single-name equity', side: 'Short', quantity: 2000, entry: 248, last: 241, pnl: 14000, weight: 1.6, liquidity: 1, region: 'United States' },
  { id: 'p13', symbol: 'TBILL', name: 'T-bill ladder', assetClass: 'Cash', side: 'Long', quantity: 1, entry: 100, last: 100, pnl: 0, weight: 11.6, liquidity: 1, region: 'United States' },
  { id: 'p14', symbol: 'USD', name: 'USD cash', assetClass: 'Cash', side: 'Long', quantity: 1, entry: 100, last: 100, pnl: 0, weight: 12.4, liquidity: 1, region: 'United States' },
];

export const TRADES = [
  { id: 't1', time: '09:32', symbol: 'ES', side: 'Buy', quantity: 8, price: 5498.25, status: 'Filled', strategy: 'Trend continuation', note: 'Added after cash open held the prior high.' },
  { id: 't2', time: '10:14', symbol: 'XAU', side: 'Buy', quantity: 20, price: 2401.4, status: 'Filled', strategy: 'Breakout', note: 'Real yields softened; size kept inside the 7% limit.' },
  { id: 't3', time: '11:05', symbol: 'USDJPY', side: 'Sell', quantity: 2000000, price: 150.12, status: 'Filled', strategy: 'Carry unwind', note: 'Reduced long-yen hedge into the Tokyo fix.' },
  { id: 't4', time: '13:18', symbol: 'BRN', side: 'Sell', quantity: 40, price: 79.55, status: 'Partial', strategy: 'Supply shock fade', note: 'Working order; 40 of 80 filled.' },
  { id: 't5', time: '14:02', symbol: 'NQ', side: 'Sell', quantity: 4, price: 19380, status: 'Filled', strategy: 'Risk trim', note: 'Trimmed into the close after VaR touched 2.0%.' },
  { id: 't6', time: '15:41', symbol: 'AAPL', side: 'Buy', quantity: 2000, price: 221.8, status: 'Filled', strategy: 'Earnings drift', note: 'Added to the existing position; catalyst window open.' },
  { id: 't7', time: '16:08', symbol: 'US10Y', side: 'Sell', quantity: 20, price: 110.62, status: 'Filled', strategy: 'Curve steepener', note: 'Hedged the front-end leg before the auction.' },
];

export const RISK_LIMITS = [
  { label: 'Gross exposure', used: 142, limit: 180, unit: '%', note: '79% of limit' },
  { label: 'Net exposure', used: 38, limit: 60, unit: '%', note: '63% of limit' },
  { label: 'Single position', used: 18.4, limit: 20, unit: '%', note: 'Watch — 92% of limit' },
  { label: 'Sector concentration', used: 28.1, limit: 35, unit: '%', note: '80% of limit' },
  { label: 'VaR 95 (1-day)', used: 2.1, limit: 3.5, unit: '%', note: '60% of limit' },
  { label: 'Liquidity', used: 4.2, limit: 7, unit: 'days', note: '60% of limit' },
  { label: 'Cash buffer', used: 12.4, limit: 5, unit: '%', note: 'Above minimum', inverse: true },
];

export const STRESS_TESTS = [
  { id: 's1', scenario: 'Equity shock −10%', impact: -14.2, note: 'Long index futures and single names dominate.' },
  { id: 's2', scenario: 'Rates +100 bp', impact: -4.8, note: 'Short duration position partly offsets.' },
  { id: 's3', scenario: 'USD +5%', impact: -2.1, note: 'Short yen and long euro are the main exposures.' },
  { id: 's4', scenario: 'Oil +20%', impact: -3.6, note: 'Short Brent futures carry the loss.' },
  { id: 's5', scenario: 'Risk-off correlation', impact: -9.4, note: 'Cross-asset hedges lose diversification.' },
  { id: 's6', scenario: 'Liquidity freeze', impact: -6.8, note: 'Days to liquidate 90% of the book.' },
];

export const VAR_SERIES = [1.7, 1.8, 1.6, 1.9, 2.0, 1.8, 1.7, 1.9, 2.1, 2.0, 1.8, 2.1];

export const INVESTORS = [
  { id: 'i1', name: 'Northstar Family Office', type: 'Family office', jurisdiction: 'United States', commitment: 35, funded: 34, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Sep 2026', email: 'ops@northstar.example' },
  { id: 'i2', name: 'Cedar Lane Endowment', type: 'Endowment', jurisdiction: 'United States', commitment: 30, funded: 29, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Sep 2026', email: 'investments@cedarlane.example' },
  { id: 'i3', name: 'Meridian Pension Trust', type: 'Pension', jurisdiction: 'United Kingdom', commitment: 25, funded: 24, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Sep 2026', email: 'alternatives@meridian.example' },
  { id: 'i4', name: 'Blue Harbor Capital', type: 'Fund of funds', jurisdiction: 'Singapore', commitment: 22, funded: 21, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Oct 2026', email: 'allocations@blueharbor.example' },
  { id: 'i5', name: 'Kestrel Fund of Funds', type: 'Fund of funds', jurisdiction: 'Switzerland', commitment: 20, funded: 19, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Daniel Ruiz', since: 'Oct 2026', email: 'managerresearch@kestrel.example' },
  { id: 'i6', name: 'Atlas Private Wealth', type: 'Private wealth', jurisdiction: 'United Arab Emirates', commitment: 18, funded: 17, unfunded: 1, kyc: 'In review', status: 'Onboarding', owner: 'Maya Chen', since: 'Nov 2026', email: 'invest@atlas.example' },
  { id: 'i7', name: 'Lakeshore Insurance', type: 'Insurance', jurisdiction: 'United States', commitment: 16, funded: 15, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Oct 2026', email: 'capitalmarkets@lakeshore.example' },
  { id: 'i8', name: 'Vantage Multi-Family', type: 'Family office', jurisdiction: 'Canada', commitment: 15, funded: 14, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Oct 2026', email: 'office@vantage.example' },
  { id: 'i9', name: 'Orchard Trust', type: 'Family office', jurisdiction: 'United Kingdom', commitment: 14, funded: 13, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Nov 2026', email: 'trust@orchard.example' },
  { id: 'i10', name: 'Summit Foundation', type: 'Endowment', jurisdiction: 'United States', commitment: 12, funded: 11, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Nov 2026', email: 'finance@summitfoundation.example' },
  { id: 'i11', name: 'Redwood Capital', type: 'Family office', jurisdiction: 'United States', commitment: 10, funded: 9, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Daniel Ruiz', since: 'Nov 2026', email: 'redwood@example.com' },
  { id: 'i12', name: 'Silverline Partners', type: 'Fund of funds', jurisdiction: 'Hong Kong', commitment: 9, funded: 8, unfunded: 1, kyc: 'In review', status: 'Pending docs', owner: 'Elena Rossi', since: 'Nov 2026', email: 'deals@silverline.example' },
  { id: 'i13', name: 'Harborlight Advisors', type: 'Private wealth', jurisdiction: 'Australia', commitment: 8, funded: 7, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Nov 2026', email: 'advice@harborlight.example' },
  { id: 'i14', name: 'Beacon Family Office', type: 'Family office', jurisdiction: 'United States', commitment: 7, funded: 6, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Nov 2026', email: 'beacon@example.com' },
  { id: 'i15', name: 'Evergreen Endowment', type: 'Endowment', jurisdiction: 'Netherlands', commitment: 6, funded: 5, unfunded: 1, kyc: 'Expired', status: 'Pending docs', owner: 'Maya Chen', since: 'Nov 2026', email: 'treasury@evergreen.example' },
  { id: 'i16', name: 'Granite Ridge', type: 'Family office', jurisdiction: 'United States', commitment: 5, funded: 4, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Daniel Ruiz', since: 'Dec 2026', email: 'office@graniteridge.example' },
  { id: 'i17', name: 'Juniper Wealth', type: 'Private wealth', jurisdiction: 'Germany', commitment: 4, funded: 3, unfunded: 1, kyc: 'Approved', status: 'Active', owner: 'Elena Rossi', since: 'Dec 2026', email: 'juniper@example.com' },
  { id: 'i18', name: 'Westfield Trust', type: 'Family office', jurisdiction: 'United States', commitment: 3, funded: 2.6, unfunded: 0.4, kyc: 'Approved', status: 'Active', owner: 'Maya Chen', since: 'Dec 2026', email: 'trust@westfield.example' },
];

export const PIPELINE = [
  { id: 'pl1', name: 'Halcyon Endowment', type: 'Endowment', stage: 'Legal', commitment: 25, probability: 80, owner: 'Elena Rossi', next: 'Side-letter review', date: '12 Dec 2026' },
  { id: 'pl2', name: 'Crestwood Pension', type: 'Pension', stage: 'Onsite', commitment: 20, probability: 65, owner: 'Maya Chen', next: 'Investment committee', date: '18 Dec 2026' },
  { id: 'pl3', name: 'Aperture Family Office', type: 'Family office', stage: 'DDQ', commitment: 15, probability: 55, owner: 'Daniel Ruiz', next: 'Operations DDQ', date: '06 Jan 2027' },
  { id: 'pl4', name: 'Longview Insurance', type: 'Insurance', stage: 'DDQ', commitment: 12, probability: 45, owner: 'Elena Rossi', next: 'Risk deep dive', date: '14 Jan 2027' },
  { id: 'pl5', name: 'Sable Fund of Funds', type: 'Fund of funds', stage: 'Intro', commitment: 10, probability: 30, owner: 'Maya Chen', next: 'First call', date: '20 Jan 2027' },
  { id: 'pl6', name: 'Tamarind Trust', type: 'Family office', stage: 'Intro', commitment: 8, probability: 25, owner: 'Daniel Ruiz', next: 'Send deck', date: '22 Jan 2027' },
  { id: 'pl7', name: 'Northwind Foundation', type: 'Endowment', stage: 'Onsite', commitment: 6, probability: 60, owner: 'Elena Rossi', next: 'Manager meeting', date: '09 Jan 2027' },
  { id: 'pl8', name: 'Pinecrest Wealth', type: 'Private wealth', stage: 'Legal', commitment: 5, probability: 75, owner: 'Maya Chen', next: 'Subscription pack', date: '16 Dec 2026' },
];

export const CAPITAL_CALLS = [
  { id: 'cc1', ref: 'Call 001', date: '15 Sep 2026', purpose: 'Initial subscription', amount: 180, due: '30 Sep 2026', funded: 100, status: 'Funded' },
  { id: 'cc2', ref: 'Call 002', date: '01 Nov 2026', purpose: 'Management fee reserve', amount: 2.4, due: '15 Nov 2026', funded: 100, status: 'Funded' },
  { id: 'cc3', ref: 'Call 003', date: '15 Jan 2027', purpose: 'Follow-on capital', amount: 18, due: '31 Jan 2027', funded: 62, status: 'Open' },
  { id: 'cc4', ref: 'Call 004', date: '15 Apr 2027', purpose: 'Audit & administration reserve', amount: 1.2, due: '30 Apr 2027', funded: 0, status: 'Scheduled' },
];

export const DISTRIBUTIONS = [
  { id: 'd1', ref: 'Distribution 001', date: '30 Jun 2026', amount: 4.2, perUnit: 17.2, status: 'Paid' },
  { id: 'd2', ref: 'Distribution 002', date: '30 Sep 2026', amount: 3.1, perUnit: 12.7, status: 'Paid' },
];

export const RESEARCH_NOTES = [
  { id: 'r1', title: 'USD strength is narrowing the macro runway', author: 'Marcus Bell', date: '28 Nov 2026', tags: ['FX', 'Macro'], conviction: 'High', status: 'Published', linked: 'USDJPY', summary: 'Rate differentials are still supportive, but positioning and the fiscal impulse argue for a smaller dollar hedge into year-end.' },
  { id: 'r2', title: 'Curve steepener: the front end is doing the work', author: 'Daniel Ruiz', date: '26 Nov 2026', tags: ['Rates', 'Relative value'], conviction: 'Medium', status: 'Published', linked: 'US10Y', summary: 'The market is pricing cuts faster than the dot plot. A 2s10s steepener keeps duration risk small while expressing the policy path.' },
  { id: 'r3', title: 'Gold breakout has a real-yield problem', author: 'Priya Nair', date: '24 Nov 2026', tags: ['Commodities', 'Risk'], conviction: 'High', status: 'Published', linked: 'XAU', summary: 'The breakout is credible, but the position is now a top-three risk. Tighten the stop and pair it with a dollar hedge.' },
  { id: 'r4', title: 'Japan normalization is a slow trade, not a single print', author: 'Marcus Bell', date: '21 Nov 2026', tags: ['Japan', 'FX'], conviction: 'Medium', status: 'In review', linked: 'NKY', summary: 'Wage data supports a gradual move, but the BoJ is unlikely to surprise. Keep the yen hedge tactical.' },
  { id: 'r5', title: 'Energy supply risk is underpriced in Brent options', author: 'Priya Nair', date: '19 Nov 2026', tags: ['Energy', 'Volatility'], conviction: 'Low', status: 'Draft', linked: 'BRN', summary: 'The short futures position has worked. Options are a cleaner way to keep the tail hedge without adding linear risk.' },
  { id: 'r6', title: 'AI capex is outrunning earnings revisions', author: 'Daniel Ruiz', date: '17 Nov 2026', tags: ['Equities', 'AI'], conviction: 'Medium', status: 'Published', linked: 'NQ', summary: 'The index is concentrated in a handful of capex winners. Trim beta, keep the earnings-drift names, and watch guidance revisions.' },
];

export const TRADE_IDEAS = [
  { id: 'ti1', idea: 'Long gold / short dollar basket', thesis: 'Real yields peak while central-bank demand stays firm.', catalyst: 'US CPI and Fed minutes', invalidation: 'Real yields make a new high', status: 'In book', owner: 'Priya Nair' },
  { id: 'ti2', idea: '2s10s steepener', thesis: 'Policy path is too hawkish relative to the front end.', catalyst: 'Payrolls and dot plot', invalidation: 'Curve makes a new low', status: 'In book', owner: 'Daniel Ruiz' },
  { id: 'ti3', idea: 'Short Brent vs long gasoline crack', thesis: 'Product tightness is masking crude supply.', catalyst: 'Refinery runs and inventories', invalidation: 'Crack collapses', status: 'Watching', owner: 'Priya Nair' },
  { id: 'ti4', idea: 'Long Japan banks / short TOPIX', thesis: 'Normalization helps net-interest margins.', catalyst: 'BoJ meeting', invalidation: 'BoJ stays on hold', status: 'Research', owner: 'Marcus Bell' },
  { id: 'ti5', idea: 'Long quality software / short semis', thesis: 'AI capex is concentrated; software earnings are steadier.', catalyst: 'Q4 guidance', invalidation: 'Semis revise higher', status: 'Watching', owner: 'Daniel Ruiz' },
];

export const MACRO_INDICATORS = [
  { label: 'US CPI YoY', value: '3.1%', trend: 'down', note: 'Core 3.4%' },
  { label: 'Core PCE YoY', value: '2.8%', trend: 'flat', note: 'Fed target 2.0%' },
  { label: 'Unemployment', value: '4.2%', trend: 'up', note: '3-month avg 4.1%' },
  { label: 'Fed funds', value: '4.50%', trend: 'flat', note: 'Next meeting 17 Dec' },
  { label: 'US 10Y', value: '4.18%', trend: 'down', note: '−18 bp MTD' },
  { label: 'DXY', value: '103.4', trend: 'up', note: '+1.2% MTD' },
  { label: 'Brent', value: '$79.10', trend: 'down', note: '−4.6% MTD' },
  { label: 'Gold', value: '$2,412', trend: 'up', note: '+3.1% MTD' },
];

export const COMPLIANCE_ITEMS = [
  { id: 'c1', item: 'Form PF working paper', owner: 'Sam Okafor', due: '15 Jan 2027', status: 'In progress', category: 'Regulatory' },
  { id: 'c2', item: 'Annual audit planning', owner: 'Maya Chen', due: '31 Jan 2027', status: 'Not started', category: 'Audit' },
  { id: 'c3', item: 'Code of Ethics attestation', owner: 'All staff', due: '31 Dec 2026', status: '6 of 6 complete', category: 'Conduct' },
  { id: 'c4', item: 'AML / KYC refresher', owner: 'Sam Okafor', due: '20 Dec 2026', status: 'In progress', category: 'AML' },
  { id: 'c5', item: 'Side-letter review', owner: 'Elena Rossi', due: '12 Dec 2026', status: 'In review', category: 'Investors' },
  { id: 'c6', item: 'Custody rule review', owner: 'Sam Okafor', due: '28 Feb 2027', status: 'Scheduled', category: 'Regulatory' },
  { id: 'c7', item: 'Business continuity test', owner: 'Maya Chen', due: '15 Mar 2027', status: 'Scheduled', category: 'Operations' },
];

export const RESTRICTED_LIST = [
  { id: 'rl1', name: 'AAPL', reason: 'Research coverage', added: '01 Nov 2026', expiry: '31 Jan 2027', status: 'Restricted' },
  { id: 'rl2', name: 'TSLA', reason: 'Investment committee', added: '15 Nov 2026', expiry: '15 Dec 2026', status: 'Restricted' },
  { id: 'rl3', name: 'NVDA', reason: 'Potential private placement', added: '20 Nov 2026', expiry: '20 Feb 2027', status: 'Watch' },
  { id: 'rl4', name: 'JPM', reason: 'Prime-broker discussions', added: '02 Nov 2026', expiry: '02 Jan 2027', status: 'Restricted' },
  { id: 'rl5', name: 'SHEL', reason: 'Research coverage', added: '10 Nov 2026', expiry: '10 Jan 2027', status: 'Watch' },
  { id: 'rl6', name: '7203.T', reason: 'Japan bank research', added: '18 Nov 2026', expiry: '18 Dec 2026', status: 'Restricted' },
];

export const PRECLEARANCE = [
  { id: 'pc1', requester: 'Marcus Bell', security: 'MSFT', side: 'Buy', submitted: '28 Nov 2026', status: 'Pending' },
  { id: 'pc2', requester: 'Priya Nair', security: 'GLD', side: 'Sell', submitted: '27 Nov 2026', status: 'Approved' },
  { id: 'pc3', requester: 'Daniel Ruiz', security: 'TLT', side: 'Buy', submitted: '26 Nov 2026', status: 'Approved' },
  { id: 'pc4', requester: 'Elena Rossi', security: 'JPM', side: 'Buy', submitted: '25 Nov 2026', status: 'Denied' },
];

export const INCIDENTS = [
  { id: 'in1', date: '14 Nov 2026', title: 'Late broker confirmation', severity: 'Low', owner: 'Maya Chen', status: 'Closed' },
  { id: 'in2', date: '22 Nov 2026', title: 'KYC document expired', severity: 'Medium', owner: 'Sam Okafor', status: 'Open' },
];

export const AUDIT_TRAIL = [
  { id: 'a1', time: '09:32', actor: 'Daniel Ruiz', action: 'Trade note added', detail: 'ES · added after cash open held the prior high.' },
  { id: 'a2', time: '10:14', actor: 'Priya Nair', action: 'Risk check run', detail: 'Gold position moved inside the 7% limit.' },
  { id: 'a3', time: '11:05', actor: 'Maya Chen', action: 'Investor updated', detail: 'Atlas Private Wealth · KYC moved to in review.' },
  { id: 'a4', time: '13:18', actor: 'Daniel Ruiz', action: 'Order staged', detail: 'BRN · 80 lots, 40 filled.' },
  { id: 'a5', time: '14:02', actor: 'Priya Nair', action: 'Risk trim', detail: 'NQ · reduced 4 contracts into the close.' },
  { id: 'a6', time: '15:41', actor: 'Marcus Bell', action: 'Research linked', detail: 'AAPL · earnings drift note linked to position.' },
  { id: 'a7', time: '16:08', actor: 'Daniel Ruiz', action: 'Hedge adjusted', detail: 'US10Y · 20 contracts added to curve steepener.' },
  { id: 'a8', time: '17:00', actor: 'System', action: 'NAV snapshot', detail: 'Demo NAV marked at 1068.4.' },
];

export const DOCUMENTS = [
  { id: 'doc1', name: 'Private placement memorandum', category: 'Offering', status: 'Draft', version: 'v0.3', owner: 'Maya Chen', updated: '28 Nov 2026', access: 'Founders' },
  { id: 'doc2', name: 'Limited partnership agreement', category: 'Fund formation', status: 'Draft', version: 'v0.2', owner: 'Legal counsel', updated: '26 Nov 2026', access: 'Founders' },
  { id: 'doc3', name: 'Subscription agreement', category: 'Offering', status: 'Draft', version: 'v0.2', owner: 'Legal counsel', updated: '26 Nov 2026', access: 'Investors' },
  { id: 'doc4', name: 'Due diligence questionnaire', category: 'Investor relations', status: 'In review', version: 'v1.1', owner: 'Elena Rossi', updated: '24 Nov 2026', access: 'Investors' },
  { id: 'doc5', name: 'Code of ethics', category: 'Compliance', status: 'Final', version: 'v1.0', owner: 'Sam Okafor', updated: '12 Nov 2026', access: 'All staff' },
  { id: 'doc6', name: 'Compliance manual', category: 'Compliance', status: 'Final', version: 'v1.0', owner: 'Sam Okafor', updated: '12 Nov 2026', access: 'All staff' },
  { id: 'doc7', name: 'Business continuity plan', category: 'Operations', status: 'Final', version: 'v1.0', owner: 'Maya Chen', updated: '10 Nov 2026', access: 'All staff' },
  { id: 'doc8', name: 'October 2026 investor letter', category: 'Reporting', status: 'Draft', version: 'v0.4', owner: 'Elena Rossi', updated: '22 Nov 2026', access: 'Investors' },
  { id: 'doc9', name: 'Side-letter template', category: 'Offering', status: 'Draft', version: 'v0.1', owner: 'Legal counsel', updated: '20 Nov 2026', access: 'Founders' },
  { id: 'doc10', name: 'Audited financial statements', category: 'Reporting', status: 'Not applicable', version: '—', owner: 'Auditor', updated: 'Not launched', access: 'Investors' },
];

export const REPORTS = [
  { id: 'rep1', name: 'Monthly investor letter', period: 'Nov 2026', type: 'Investor', status: 'Draft', owner: 'Elena Rossi', updated: '29 Nov 2026' },
  { id: 'rep2', name: 'NAV pack', period: 'Nov 2026', type: 'Operations', status: 'Ready', owner: 'Maya Chen', updated: '30 Nov 2026' },
  { id: 'rep3', name: 'Performance attribution', period: 'Nov 2026', type: 'Risk', status: 'Ready', owner: 'Priya Nair', updated: '30 Nov 2026' },
  { id: 'rep4', name: 'Risk report', period: 'Q4 2026', type: 'Risk', status: 'Draft', owner: 'Priya Nair', updated: '28 Nov 2026' },
  { id: 'rep5', name: 'Form PF working paper', period: 'FY 2026', type: 'Regulatory', status: 'In progress', owner: 'Sam Okafor', updated: '25 Nov 2026' },
  { id: 'rep6', name: 'Quarterly compliance report', period: 'Q4 2026', type: 'Compliance', status: 'Draft', owner: 'Sam Okafor', updated: '24 Nov 2026' },
];

export const SERVICE_PROVIDERS = [
  { id: 'sp1', role: 'Prime broker', name: 'Not appointed', status: 'Not appointed', owner: 'Maya Chen', note: 'Shortlist under review' },
  { id: 'sp2', role: 'Fund administrator', name: 'Not appointed', status: 'Not appointed', owner: 'Maya Chen', note: 'NAV and investor services' },
  { id: 'sp3', role: 'Auditor', name: 'Not appointed', status: 'Not appointed', owner: 'Sam Okafor', note: 'Annual audit' },
  { id: 'sp4', role: 'Legal counsel', name: 'Not appointed', status: 'Not appointed', owner: 'Maya Chen', note: 'Fund formation' },
  { id: 'sp5', role: 'Tax adviser', name: 'Not appointed', status: 'Not appointed', owner: 'Maya Chen', note: 'Fund and investor tax' },
  { id: 'sp6', role: 'Compliance consultant', name: 'Not appointed', status: 'Not appointed', owner: 'Sam Okafor', note: 'Regulatory programme' },
];

export const RECONCILIATIONS = [
  { id: 'rc1', item: 'Cash', source: 'Prime broker', status: 'Demo reconciled', difference: 0, updated: '30 Nov 2026' },
  { id: 'rc2', item: 'Positions', source: 'Execution', status: 'Demo reconciled', difference: 0, updated: '30 Nov 2026' },
  { id: 'rc3', item: 'NAV', source: 'Fund admin', status: 'Pending', difference: null, updated: '30 Nov 2026' },
  { id: 'rc4', item: 'Management fee', source: 'Fund admin', status: 'Pending', difference: null, updated: '30 Nov 2026' },
  { id: 'rc5', item: 'FX translations', source: 'Custody', status: 'Demo reconciled', difference: 0, updated: '30 Nov 2026' },
];

export const FEE_LINES = [
  { label: 'Management fee', amount: 3.7, basis: '1.5% of NAV' },
  { label: 'Fund administration', amount: 0.4, basis: 'Estimated' },
  { label: 'Audit', amount: 0.2, basis: 'Estimated' },
  { label: 'Legal', amount: 0.3, basis: 'Estimated' },
  { label: 'Technology & data', amount: 0.2, basis: 'Estimated' },
  { label: 'Other operating', amount: 0.1, basis: 'Estimated' },
];

export const TEAM = [
  { id: 'tm1', name: 'Maya Chen', role: 'Chief Operating Officer', email: 'maya@tradingbible.example', access: 'Admin', status: 'Demo seat' },
  { id: 'tm2', name: 'Daniel Ruiz', role: 'Chief Investment Officer', email: 'daniel@tradingbible.example', access: 'Portfolio', status: 'Demo seat' },
  { id: 'tm3', name: 'Priya Nair', role: 'Head of Risk', email: 'priya@tradingbible.example', access: 'Risk', status: 'Demo seat' },
  { id: 'tm4', name: 'Marcus Bell', role: 'Head of Research', email: 'marcus@tradingbible.example', access: 'Research', status: 'Demo seat' },
  { id: 'tm5', name: 'Elena Rossi', role: 'Head of Investor Relations', email: 'elena@tradingbible.example', access: 'Investors', status: 'Demo seat' },
  { id: 'tm6', name: 'Sam Okafor', role: 'Compliance Officer', email: 'sam@tradingbible.example', access: 'Compliance', status: 'Demo seat' },
];

export const ACTIVITY = [
  { id: 'ac1', time: '09:32', actor: 'Daniel Ruiz', action: 'Added to ES', detail: '8 contracts at 5,498.25', tone: 'gold' },
  { id: 'ac2', time: '10:14', actor: 'Priya Nair', action: 'Risk check passed', detail: 'Gold inside 7% limit', tone: 'green' },
  { id: 'ac3', time: '11:05', actor: 'Maya Chen', action: 'Investor KYC', detail: 'Atlas Private Wealth · in review', tone: 'amber' },
  { id: 'ac4', time: '13:18', actor: 'Daniel Ruiz', action: 'Order staged', detail: 'Brent · 80 lots', tone: 'blue' },
  { id: 'ac5', time: '15:41', actor: 'Marcus Bell', action: 'Research linked', detail: 'AAPL earnings drift', tone: 'violet' },
  { id: 'ac6', time: '17:00', actor: 'System', action: 'NAV snapshot', detail: 'Demo NAV 1,068.4', tone: 'gold' },
];

export const UPCOMING = [
  { id: 'up1', date: '05 Dec', title: 'Investment committee', owner: 'Daniel Ruiz', tone: 'gold' },
  { id: 'up2', date: '12 Dec', title: 'Side-letter review', owner: 'Elena Rossi', tone: 'amber' },
  { id: 'up3', date: '17 Dec', title: 'Fed decision', owner: 'Priya Nair', tone: 'blue' },
  { id: 'up4', date: '31 Dec', title: 'Code of Ethics attestation', owner: 'All staff', tone: 'green' },
  { id: 'up5', date: '15 Jan', title: 'Form PF working paper', owner: 'Sam Okafor', tone: 'amber' },
];

export const OPERATING_RHYTHM = {
  Daily: [
    'Mark the book and reconcile cash and positions',
    'Review overnight risk, VaR and limit utilisation',
    'Clear the trade blotter and link notes to the journal',
    'Triage investor and compliance queues',
  ],
  Weekly: [
    'Run the investment committee and update the trade pipeline',
    'Review liquidity, concentration and stress-test changes',
    'Publish the internal research note and update the restricted list',
    'Check capital-call and subscription-document progress',
  ],
  Monthly: [
    'Strike the demo NAV and reconcile the administrator pack',
    'Draft the investor letter and performance attribution',
    'Review fees, expenses and service-provider SLAs',
    'Close the compliance calendar and archive evidence',
  ],
  Quarterly: [
    'Board pack, risk report and compliance report',
    'Investor update and capital-account statements',
    'Review prime-broker, administrator and auditor appointments',
    'Refresh the DDQ and side-letter templates',
  ],
};

export const ROLE_MATRIX = [
  { role: 'Admin', portfolio: true, investors: true, compliance: true, documents: true, settings: true },
  { role: 'Portfolio', portfolio: true, investors: false, compliance: false, documents: true, settings: false },
  { role: 'Risk', portfolio: true, investors: false, compliance: true, documents: true, settings: false },
  { role: 'Research', portfolio: true, investors: false, compliance: false, documents: true, settings: false },
  { role: 'Investors', portfolio: false, investors: true, compliance: false, documents: true, settings: false },
  { role: 'Compliance', portfolio: true, investors: true, compliance: true, documents: true, settings: false },
];

export const INTEGRATIONS = [
  { id: 'int1', name: 'Market data', detail: 'Terminal feed and reference prices', status: 'Demo feed' },
  { id: 'int2', name: 'Prime broker', detail: 'Positions, fills and cash', status: 'Not connected' },
  { id: 'int3', name: 'Fund administrator', detail: 'NAV, capital accounts and statements', status: 'Not connected' },
  { id: 'int4', name: 'Investor CRM', detail: 'Pipeline, contacts and activity', status: 'Demo workspace' },
  { id: 'int5', name: 'DocuSign', detail: 'Subscription and side-letter execution', status: 'Demo mode' },
  { id: 'int6', name: 'Email', detail: 'Investor letters and capital-call notices', status: 'Demo mode' },
];
