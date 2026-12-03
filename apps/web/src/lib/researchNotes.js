// Public research notes. These are explanatory records, not investment
// research, performance claims or an offering. Sources point to the public
// pages that carry the underlying policy or status.
export const RESEARCH_NOTES = [
  {
    slug: 'a-backtest-is-not-a-track-record',
    title: 'A backtest is not a track record',
    navLabel: 'Backtest ≠ track record',
    category: 'Evidence',
    date: '2026-12-03',
    readingTime: '6 min read',
    author: 'TradingBible Research',
    reviewer: 'No external reviewer appointed',
    summary: 'A simulated series can test a rule. It cannot prove that an investor earned the return, that the execution was available or that the result survived a different market regime.',
    sections: [
      {
        heading: 'What a backtest can show',
        paragraphs: [
          'A backtest is a controlled experiment on historical data. It can show that a rule is internally consistent, that its assumptions are testable and that a result is sensitive to a parameter, a cost model or a sample window. That is useful. It is also the beginning of diligence, not the end of it.',
          'The output depends on the data. A vendor series with gaps, a survivorship-biased universe or a look-ahead error can produce a beautiful curve that no trader could have earned. The first question is not “what was the return?” It is “what data, what universe and what assumptions produced it?”',
        ],
      },
      {
        heading: 'What it cannot show',
        paragraphs: [
          'A backtest cannot show that a fill was available at the printed price, that liquidity was present at the size, or that the strategy survived the costs, borrow, financing and taxes of the period. It cannot show how the rule behaved when the market changed, or whether the person running it would have followed it through a drawdown.',
          'A simulated result is not an audited NAV. It is not an investor return. It is not evidence that a fund vehicle, administrator, auditor or track record exists. Those are separate records with separate evidence.',
        ],
      },
      {
        heading: 'What a track record needs',
        paragraphs: [
          'A fund track record normally rests on actual capital, a defined vehicle, an independent administrator or auditor, a verifiable NAV history and a clear fee and cost record. The exact standard depends on the jurisdiction and the audience, but the direction is always the same: an outside party must be able to check the number.',
          'TradingBible does not claim that standard today. TradingBible Capital is proposed. There is no fund vehicle, outside capital, AUM, audited return series or investor offering. The hedge-fund page lists those gaps rather than filling them with a simulated curve.',
        ],
      },
      {
        heading: 'How the record is labelled',
        paragraphs: [
          'The methodology page separates live, delayed or reference, illustrative or demo, and proposed or not live. A backtest belongs in the illustrative category unless it is clearly identified as a test of a rule. It must never be presented as a live track record.',
          'If a figure cannot show its source, timestamp and status, it should be removed or labelled as an estimate. A polished interface is not a substitute for evidence.',
        ],
      },
    ],
    sources: [
      { label: 'TradingBible methodology', to: '/methodology' },
      { label: 'Risk disclosure', to: '/risk' },
      { label: 'Hedge-fund status and gaps', to: '/hedge-funds' },
      { label: 'Financial services status', to: '/financial' },
    ],
  },
  {
    slug: 'five-traded-markets-one-risk-book',
    title: 'Five traded markets, one risk book',
    navLabel: 'Five markets, one book',
    category: 'Market structure',
    date: '2026-12-03',
    readingTime: '5 min read',
    author: 'TradingBible Research',
    reviewer: 'No external reviewer appointed',
    summary: 'The market count is not a marketing score. It is a boundary around what the desk actually covers — and why digital-asset balances are not a sixth order book.',
    sections: [
      {
        heading: 'The five traded market groups',
        paragraphs: [
          'TradingBible describes five traded market groups: foreign exchange, crypto, metals, indices and commodities. The grouping is a product boundary, not a claim that every instrument in every group is available on every plan or from every feed.',
          'The markets atlas lists the session window, the reference venues and a small set of example instruments for each group. It does not display prices. A price belongs in the terminal, next to its source, timestamp and feed state.',
        ],
      },
      {
        heading: 'Digital assets are balances, not a sixth order book',
        paragraphs: [
          'Digital-asset balances are a separate capability. A member can track self-custody BTC, ETH, USDC and Solana balances alongside the trading record. That does not create a sixth traded market, a sixth order book or a claim that every token is tradable on the platform.',
          'The distinction matters because a balance is a holding, not a quote. A wallet balance can be read from a chain or a provider; a market requires a venue, a book and an execution path. The public copy keeps those ideas separate.',
        ],
      },
      {
        heading: 'Why one risk book',
        paragraphs: [
          'A trader can hold forex, crypto, metals, indices and commodities at the same time. The risk is not five separate numbers. It is the combined exposure, the correlation between positions and the capital that supports all of them.',
          'One risk book lets the same sizing rule, stop discipline and exposure check apply across the groups. The point is not to trade more. It is to see the whole book before adding another position.',
        ],
      },
      {
        heading: 'What is not claimed',
        paragraphs: [
          'No market is described as live or licensed until the required approvals exist. No feed is described as real-time without a source and a timestamp. No venue partnership, exchange membership or execution permission is implied by the atlas.',
          'The atlas is a reference page. The terminal is the working surface. The record is the evidence.',
        ],
      },
    ],
    sources: [
      { label: 'Markets atlas', to: '/markets' },
      { label: 'Risk management', to: '/features/risk-management' },
      { label: 'Market data', to: '/features/market-data' },
      { label: 'Methodology', to: '/methodology' },
    ],
  },
  {
    slug: 'delaware-is-not-a-licence',
    title: 'Delaware is not a licence',
    navLabel: 'Delaware ≠ licence',
    category: 'Company & regulation',
    date: '2026-12-03',
    readingTime: '5 min read',
    author: 'TradingBible Research',
    reviewer: 'No external reviewer appointed',
    summary: 'A certificate of incorporation creates a company. It does not authorise banking, payments, e-money, card issuance, brokerage or investment advice.',
    sections: [
      {
        heading: 'What Delaware formation does',
        paragraphs: [
          'TradingBible Holdings. Inc. is a Delaware stock corporation, formed on 28 October 2026 under file number 10821679. The certificate prints the name with a period after Holdings; the comma form is the intended commercial name and a certificate of correction is pending.',
          'Formation gives the company a legal existence, a registered agent, a file number and a governance record. It does not give the company a financial-services permission. Those are different regimes with different regulators, applications and ongoing obligations.',
        ],
      },
      {
        heading: 'What it does not do',
        paragraphs: [
          'A Delaware certificate does not make TradingBible a bank, a card issuer, an e-money institution, a payment institution, a broker-dealer or an investment adviser. It does not authorise wallet or stored-value services. It does not authorise a Mastercard programme, a card BIN or a settlement account.',
          'The financial page states this directly: Delaware incorporation is not a financial-services licence. The company must still obtain the required approvals in each jurisdiction where it intends to offer a regulated service, usually with licensed partners.',
        ],
      },
      {
        heading: 'Where services may be offered',
        paragraphs: [
          'The jurisdiction where a company is incorporated is not the jurisdiction where a financial service is offered. A service can be lawful in one market and require a licence, a local entity, a partner or a filing in another. The analysis has to be done market by market.',
          'The board direction is all markets, sequenced by licensing readiness. That is a direction, not a claim. No market is described as live or licensed until the approvals exist and the operating entity is identified.',
        ],
      },
      {
        heading: 'What to ask before a launch claim',
        paragraphs: [
          'Ask which entity contracts with the customer, which regulator has approved the activity, which partner holds the licence, where funds are held, what happens in a dispute and which disclosures the customer receives. If any answer is missing, the service is not ready to be described as live.',
          'TradingBible publishes the gap rather than filling it with a logo. The card programme, wallet, fund and investment-adviser status remain proposed or blocked until the underlying records exist.',
        ],
      },
    ],
    sources: [
      { label: 'Financial services status', to: '/financial' },
      { label: 'Company record', to: '/about' },
      { label: 'Risk disclosure', to: '/risk' },
      { label: 'Methodology', to: '/methodology' },
    ],
  },
  {
    slug: 'read-only-is-a-feature',
    title: 'Read-only is a feature, not a limitation',
    navLabel: 'Read-only by design',
    category: 'Security',
    date: '2026-12-03',
    readingTime: '4 min read',
    author: 'TradingBible Research',
    reviewer: 'No external reviewer appointed',
    summary: 'A journal needs permission to read balances, positions and fills. It does not need permission to place orders, move funds or change the account.',
    sections: [
      {
        heading: 'The permission boundary',
        paragraphs: [
          'TradingBible connects to a supported live broker or wallet to read balances, positions and fills. It does not place orders, withdraw funds or modify the connected account. The connection is a read path into the record, not a key to the capital.',
          'The app names the platform, the scope and the last sync. A member can revoke a connection without deleting the history that was already reviewed. That is the smallest permission that does the journaling job.',
        ],
      },
      {
        heading: 'Why the boundary matters',
        paragraphs: [
          'A leaked read-only credential has a smaller blast radius than a trading or withdrawal credential. It also makes the system easier to audit: the connection can only observe, so a missing balance is a data problem, not an execution problem.',
          'Read-only does not mean risk-free. The credential still needs encryption, access control and revocation. The point is to limit what the credential can do if it is misused.',
        ],
      },
      {
        heading: 'What sync can and cannot prove',
        paragraphs: [
          'Synced fills are user-provided account data. They are useful for a journal and a review. They are not an audited track record, a fund NAV or proof of an investment return. Demo accounts are excluded so the record does not mix simulated results into live performance.',
          'A broker connection also does not prove that a strategy is good. It proves that a trade was recorded. The quality of the decision still has to be reviewed against the plan, the risk and the outcome.',
        ],
      },
      {
        heading: 'What to check before connecting',
        paragraphs: [
          'Check the provider, the permission scope, the last sync and the revoke path. Use a read-only key, never a password, and never a key with withdrawal or trading permission. If the provider is not supported, the app should say so rather than pretending to sync.',
          'The security page records the access model. The methodology page records how user data is labelled. The broker feature pages explain the connection without turning it into a performance claim.',
        ],
      },
    ],
    sources: [
      { label: 'Broker integrations', to: '/features/broker-integrations' },
      { label: 'Broker connections', to: '/features/broker-connections' },
      { label: 'Security', to: '/security' },
      { label: 'Methodology', to: '/methodology' },
    ],
  },
];

export function getResearchNote(slug) {
  return RESEARCH_NOTES.find((note) => note.slug === slug) || null;
}
