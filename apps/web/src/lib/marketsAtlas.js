// Public reference atlas. This is deliberately not a quote board: it records
// coverage, sessions, venues and example instruments without inventing prices.
export const MARKETS_ATLAS_META = {
  title: 'TradingBible markets atlas',
  description: 'Reference coverage of the five traded market groups, their session windows, example instruments and the feed status behind each surface. No live prices are displayed.',
  updated: '2026-12-03',
  notice: 'Reference information only. No price, execution, venue partnership or live-market claim is made on this page.',
};

export const MARKET_GROUPS = [
  {
    id: 'forex',
    label: 'Foreign exchange',
    icon: 'DollarSign',
    status: 'Reference / broker-dependent',
    tone: 'blue',
    session: '24 hours, Sunday 22:00 UTC to Friday 22:00 UTC. Venue and daylight-saving rules can shift the open and close.',
    venues: 'Interbank and ECN venues, broker feeds',
    examples: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'],
    note: 'FX is an over-the-counter market. A broker quote is not a central-exchange print, and the feed state depends on the provider.',
    terminalSymbol: 'EURUSD',
  },
  {
    id: 'crypto',
    label: 'Crypto',
    icon: 'Bitcoin',
    status: 'Live when connected',
    tone: 'green',
    session: '24 hours a day, seven days a week. Public venue availability depends on region, provider and connectivity.',
    venues: 'Binance public market data; server-side proxy fallback',
    examples: ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD'],
    note: 'Crypto quotes and order flow use public venue data. No order placement, withdrawal or custody is provided by the market-data connection.',
    terminalSymbol: 'BTCUSD',
  },
  {
    id: 'metals',
    label: 'Metals',
    icon: 'Coins',
    status: 'Reference / delayed',
    tone: 'amber',
    session: 'Spot metals trade approximately 23 hours a day, Sunday 23:00 UTC to Friday 22:00 UTC, with a daily break. Futures hours vary by exchange.',
    venues: 'OTC spot venues, futures exchanges, licensed data providers',
    examples: ['XAUUSD', 'XAGUSD', 'PLATINUM', 'COPPER'],
    note: 'Spot and futures are different instruments with different hours, settlement and margin. The atlas does not treat them as interchangeable.',
    terminalSymbol: 'XAUUSD',
  },
  {
    id: 'indices',
    label: 'Indices',
    icon: 'BarChart3',
    status: 'Reference / delayed',
    tone: 'amber',
    session: 'Cash sessions vary by exchange. U.S. cash equities trade 14:30–21:00 UTC. Index futures trade nearly 23 hours, Sunday 23:00 UTC to Friday 22:00 UTC.',
    venues: 'Equity exchanges, futures exchanges, licensed data providers',
    examples: ['ES', 'NQ', 'SPX', 'VIX'],
    note: 'An index level is not a tradable instrument. Futures, options and ETFs have their own contract terms, hours and risks.',
    terminalSymbol: 'ES',
  },
  {
    id: 'commodities',
    label: 'Commodities',
    icon: 'Activity',
    status: 'Reference / delayed',
    tone: 'amber',
    session: 'Futures sessions vary by exchange and contract. Energy and metals often trade nearly 23 hours; agriculture has shorter sessions and contract-specific breaks.',
    venues: 'Futures exchanges, licensed data providers',
    examples: ['WTIUSD', 'BRENT', 'NATGAS', 'CORN'],
    note: 'Commodity futures involve contract expiry, roll, margin and physical-delivery terms. A continuous chart is a reference series, not a deliverable contract.',
    terminalSymbol: 'WTIUSD',
  },
];

export const REFERENCE_COVERAGE = [
  {
    id: 'digital-assets',
    label: 'Digital-asset balances',
    icon: 'Wallet',
    status: 'Balances only',
    tone: 'blue',
    body: 'Self-custody BTC, ETH, USDC and Solana balances can be tracked beside the trading record. A balance is a holding, not a sixth order book, quote or execution venue.',
  },
  {
    id: 'listed-equities',
    label: 'Listed equities and sectors',
    icon: 'Layers',
    status: 'Reference coverage',
    tone: 'amber',
    body: 'U.S. listed equities and sector ETFs appear in the terminal where a feed is configured. They are not counted as a separate traded-market group and are not a promise of execution.',
  },
];

export const ATLAS_NON_CLAIMS = [
  'No price is displayed on this page. The terminal shows a quote only when a real feed supplies it, with source and timestamp.',
  'No exchange, broker, venue or data-provider partnership is announced by this atlas.',
  'No market is described as live or licensed until the required approvals and operating entity exist.',
  'No order placement, withdrawal, custody or execution service is provided by the market-data connection.',
  'No fund, card, wallet or investment product is offered by this page.',
];
