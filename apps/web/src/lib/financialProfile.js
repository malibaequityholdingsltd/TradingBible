export const FINANCIAL_ENTITY = {
  legalName: 'TradingBible Holdings. Inc.',
  preferredName: 'TradingBible Holdings, Inc.',
  filedName: 'TradingBible Holdings. Inc.',
  jurisdiction: 'Delaware, United States',
  fileNumber: '10821679',
  formed: '28 October 2026',
  goodStanding: '3 November 2026',
  note: 'Incorporation is a corporate status, not a financial-services licence.',
};

export const FINANCIAL_STATUS = [
  {
    label: 'Wallet interface',
    value: 'Built',
    tone: 'blue',
    note: 'Balances, funding records, statements, transfers and crypto tracking exist in the product. Production funding and payouts depend on provider activation.',
  },
  {
    label: 'Card designs',
    value: 'Preview only',
    tone: 'amber',
    note: 'Virtual and physical designs, controls and an interest-request flow exist. Every production card is labelled Not issued.',
  },
  {
    label: 'Production cards',
    value: 'Not issued',
    tone: 'red',
    note: 'No real card, cardholder, PAN, expiry, CVV or live card balance exists.',
  },
  {
    label: 'Issuer / BIN sponsor',
    value: 'Not appointed',
    tone: 'red',
    note: 'No approved issuer, BIN sponsor or card programme manager is in place.',
  },
  {
    label: 'Card-network partnership',
    value: 'None announced',
    tone: 'red',
    note: 'No network partnership, programme approval or endorsement is claimed.',
  },
  {
    label: 'Target markets',
    value: 'All markets · sequenced',
    tone: 'amber',
    note: 'Board direction is all markets, sequenced by licensing readiness. No market is live for card issuance; the US and Nigeria are active workstreams, not an exclusive list.',
  },
];

export const FINANCIAL_MODULES = [
  {
    icon: 'Wallet',
    title: 'Wallet',
    status: 'Built',
    tone: 'blue',
    body: 'A single place for wallet balances, funding records, withdrawals and statements.',
    points: ['Member wallet interface', 'Ledger records and statements', 'Crypto tracking is separate from card funds'],
  },
  {
    icon: 'CreditCard',
    title: 'My cards',
    status: 'Preview',
    tone: 'amber',
    body: 'Virtual and physical card designs with the controls a cardholder would expect.',
    points: ['Freeze and unfreeze design', 'Spending limits and online controls', 'No production card is issued'],
  },
  {
    icon: 'ArrowLeftRight',
    title: 'Transfers',
    status: 'Limited',
    tone: 'amber',
    body: 'Member transfers and bank-payout readiness exist; international card-funded transfers do not.',
    points: ['Member-to-member transfers', 'Payout readiness checks', 'Cross-border rails require partners'],
  },
  {
    icon: 'ReceiptText',
    title: 'Transactions',
    status: 'Built',
    tone: 'blue',
    body: 'Wallet activity and statements are recorded. Card authorisation history requires an issuer.',
    points: ['Wallet history and statements', 'Downloadable records', 'Card history is not live'],
  },
  {
    icon: 'ShieldCheck',
    title: 'Security',
    status: 'Partial',
    tone: 'amber',
    body: 'Account security is live; card-specific 3-D Secure and tokenisation depend on the issuer.',
    points: ['Passkeys and session controls', 'KYC-gated profile', '3-D Secure and tokenisation not live'],
  },
  {
    icon: 'Gift',
    title: 'Rewards',
    status: 'Planned',
    tone: 'muted',
    body: 'No cashback, loyalty or merchant-offer programme is active.',
    points: ['No published reward rate', 'No points balance', 'Any future benefit requires approval'],
  },
];

export const JURISDICTION_ROWS = [
  {
    question: 'What it establishes',
    corporate: 'Corporate existence, governing law and limited liability.',
    market: 'Permission to provide specific financial services to customers in that market.',
  },
  {
    question: 'What it does not establish',
    corporate: 'A bank, issuer, e-money or payment licence.',
    market: 'Network access, programme approval or card issuance on its own.',
  },
  {
    question: 'Who approves',
    corporate: 'Delaware Division of Corporations for corporate filings.',
    market: 'The local regulator plus a licensed issuer/BIN sponsor and processor.',
  },
  {
    question: 'TradingBible today',
    corporate: `Formed ${FINANCIAL_ENTITY.formed}; file no. ${FINANCIAL_ENTITY.fileNumber}; good standing ${FINANCIAL_ENTITY.goodStanding}.`,
    market: 'All markets is the board direction; no market has a financial-services licence or an approved card programme. The US and Nigeria are active workstreams, not an exclusive list.',
  },
  {
    question: 'Card issuance',
    corporate: 'Not authorised by incorporation.',
    market: 'Requires an approved issuer, programme and local permissions.',
  },
];

export const CARD_JOURNEY = [
  {
    step: '01',
    title: 'Board sets the perimeter',
    status: 'Open',
    tone: 'amber',
    body: 'Approve the all-markets direction, the first-wave sequencing criteria, operating entity, risk appetite and spend authority before any partner is approached.',
  },
  {
    step: '02',
    title: 'Issuer and processor selected',
    status: 'Not started',
    tone: 'red',
    body: 'Score licensed issuers/BIN sponsors and processors on market coverage, compliance, reconciliation, references and total cost. Start with one market that can be supported in writing.',
  },
  {
    step: '03',
    title: 'Regulatory assessment',
    status: 'Not started',
    tone: 'red',
    body: 'Counsel confirms the licensing, e-money, AML, sanctions, privacy and consumer-protection perimeter in each market.',
  },
  {
    step: '04',
    title: 'Programme application',
    status: 'Not started',
    tone: 'red',
    body: 'Submit corporate, beneficial-ownership, business, compliance, security, funding and volume evidence to the issuer.',
  },
  {
    step: '05',
    title: 'Ledger and issuer integration',
    status: 'Designed',
    tone: 'amber',
    body: 'Authorisation holds, clearing, settlement, reversal, refund and daily reconciliation are specified before a pilot.',
  },
  {
    step: '06',
    title: 'Sandbox, then limited pilot',
    status: 'Partial',
    tone: 'amber',
    body: 'A sandbox test card exists. A production pilot requires approved terms, KYC, funding and written programme approval.',
  },
];

export const CARD_CONTROLS = [
  {
    icon: 'Scale',
    title: 'Issuer is authoritative',
    body: 'A card authorisation is recorded from the issuer response, not from a frontend success message. The wallet never deducts on a guess.',
  },
  {
    icon: 'RefreshCw',
    title: 'Daily reconciliation',
    body: 'Issuer records, ledger entries and settlement reports are compared daily. Exceptions go to operations; they are not silently written off.',
  },
  {
    icon: 'Lock',
    title: 'No PAN or CVV storage',
    body: 'Card numbers, expiry dates and security codes are never stored, logged, analysed or placed in support tickets.',
  },
  {
    icon: 'ShieldCheck',
    title: 'Fraud and disputes',
    body: 'Freeze, lost/stolen, chargeback, refund and error-resolution procedures are defined before a production cardholder is created.',
  },
  {
    icon: 'KeyRound',
    title: 'Least privilege',
    body: 'Card controls and manual adjustments are role-based, logged and separated from ordinary support access.',
  },
  {
    icon: 'Globe2',
    title: 'Market by market',
    body: 'All markets is the direction, not a licence. A US programme does not authorise a Nigerian or any other programme; each market needs its own entity, partner, disclosures and approvals.',
  },
];

export const NOT_CLAIMED = [
  'No Mastercard or other card-network partnership is announced.',
  'No production debit card has been issued or activated.',
  'No live card balance, card number, expiry date or CVV exists.',
  'Apple Pay, Google Pay and wallet provisioning are not live.',
  'Wallet balances are not represented as insured bank deposits.',
  'No launch date, approval, market availability or card limit is promised.',
  'An all-markets direction is not global availability or a licence in any market.',
  'No card revenue, sponsorship or investor commitment is assumed.',
  'Registering interest is not a card application or an approval.',
];

export const FINANCIAL_FAQ = [
  {
    q: 'Can I get a TradingBible card today?',
    a: 'No. Card designs and an interest-request flow exist, but no production card is issued. A card can be issued only after an approved issuer, programme, identity verification and funding arrangement are in place.',
  },
  {
    q: 'Is TradingBible a bank?',
    a: 'No. TradingBible is a Delaware technology company. It is not a bank, card issuer, e-money institution or payment institution.',
  },
  {
    q: 'Does Delaware incorporation allow card issuance in Nigeria?',
    a: 'No. Delaware incorporation establishes the company; it does not authorise financial services in Nigeria or anywhere else. Each market requires its own regulatory analysis and licensed partners.',
  },
  {
    q: 'Does “all markets” mean the card is available everywhere?',
    a: 'No. All markets is the board direction, not a live availability claim. Each market is sequenced by licensing readiness, issuer/BIN-sponsor coverage, processor support and local counsel. No market is live today.',
  },
  {
    q: 'Is my wallet balance insured?',
    a: 'Wallet balances are not represented as insured bank deposits. Any protection depends on the licensed provider, the funding model and the terms that apply to that balance. Do not treat the wallet as a deposit account.',
  },
  {
    q: 'Will the card be a Mastercard?',
    a: 'Card-network partnerships are under evaluation. No Mastercard or other network partnership, programme approval or endorsement is announced. Any future use of network marks requires written approval.',
  },
  {
    q: 'What happens when I register card interest?',
    a: 'It creates a support request so the team can contact you if a compliant programme opens. It is not a card application, credit check, identity verification or approval.',
  },
];

export const FINANCIAL_LINKS = [
  { label: 'Open the wallet', to: '/app/wallet?tab=cards' },
  { label: 'Ask about cards', to: '/contact?topic=card' },
  { label: 'Security programme', to: '/security' },
  { label: 'Blocked items', to: '/faq' },
];
