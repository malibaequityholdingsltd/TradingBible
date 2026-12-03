// Pre-launch fund-construction data.
//
// TradingBible Capital is a proposed fund. There is no fund vehicle, outside
// capital, AUM, investor, position, trade, NAV, service-provider appointment,
// fund document, report or track record. The arrays that would hold those
// records are intentionally empty. The build register below records the real
// legal, regulatory, fiduciary and operating work that has not been done.
//
// Do not seed this file with illustrative fund figures. If a number is not
// supported by evidence, the interface must show a gap, not a placeholder.

export const FUND_PROFILE = {
  legalName: 'TradingBible Capital',
  shortName: 'TBC Capital',
  code: 'TBC-01 (proposed)',
  strategy: 'Global macro & systematic futures (proposed)',
  status: 'Pre-launch — no fund vehicle',
  vehicle: 'No fund vehicle formed',
  domicile: 'Not decided — Cayman Islands under consideration',
  baseCurrency: 'USD (proposed)',
  fiscalYearEnd: 'Not set — no fund vehicle',
  inception: 'Not launched',
  administrator: 'Not appointed',
  auditor: 'Not appointed',
  primeBroker: 'Not appointed',
  legalCounsel: 'Not appointed',
  compliance: 'Not appointed',
  timezone: 'America/New_York',
  reportingCadence: 'Not set — no fund vehicle',
  redemptionTerms: 'Not set — no fund vehicle',
  lockup: 'Not set',
  noticePeriod: 'Not set',
  managerEntity: 'TradingBible Holdings. Inc. (Delaware)',
  managerFileNumber: '10821679',
  managerFormed: '28 October 2026',
  managerGoodStanding: '3 November 2026',
  fundEntity: 'None',
  offering: 'None',
  aum: 'Not applicable — no fund vehicle',
  trackRecord: 'None',
};

// Empty because no fund, portfolio, investor, document, report or capital
// record exists. Do not populate these with sample data.
export const NAV_SERIES = [];
export const ALLOCATION = [];
export const POSITIONS = [];
export const TRADES = [];
export const RISK_LIMITS = [];
export const STRESS_TESTS = [];
export const VAR_SERIES = [];
export const INVESTORS = [];
export const PIPELINE = [];
export const CAPITAL_CALLS = [];
export const DISTRIBUTIONS = [];
export const RESEARCH_NOTES = [];
export const TRADE_IDEAS = [];
export const MACRO_INDICATORS = [];
export const COMPLIANCE_ITEMS = [];
export const RESTRICTED_LIST = [];
export const PRECLEARANCE = [];
export const INCIDENTS = [];
export const AUDIT_TRAIL = [];
export const DOCUMENTS = [];
export const REPORTS = [];
export const RECONCILIATIONS = [];
export const FEE_LINES = [];
export const TEAM = [];
export const ACTIVITY = [];
export const UPCOMING = [];
export const LP_STATEMENTS = [];
export const LP_REQUESTS = [];
export const AUDIT_EVENTS = [];

// Real provider gaps. "Not appointed" is the fact; the note is the requirement.
export const SERVICE_PROVIDERS = [
  { id: 'sp1', role: 'Prime broker', name: 'Not appointed', status: 'Not appointed', owner: 'Board', note: 'Financing, custody, margin and counterparty terms.' },
  { id: 'sp2', role: 'Fund administrator', name: 'Not appointed', status: 'Not appointed', owner: 'Board', note: 'Independent NAV, capital accounts and investor services.' },
  { id: 'sp3', role: 'Auditor', name: 'Not appointed', status: 'Not appointed', owner: 'Audit committee', note: 'Registered firm with fund experience.' },
  { id: 'sp4', role: 'Legal counsel', name: 'Not appointed', status: 'Not appointed', owner: 'Board', note: 'Fund domicile and manager-jurisdiction counsel.' },
  { id: 'sp5', role: 'Tax adviser', name: 'Not appointed', status: 'Not appointed', owner: 'Board', note: 'Fund, manager and investor tax reporting.' },
  { id: 'sp6', role: 'Compliance officer', name: 'Not appointed', status: 'Not appointed', owner: 'Board', note: 'Independent CCO role and compliance programme.' },
];

// A proposed operating model, not a record of completed work. Remove any
// instruction that implies a live NAV, trade or investor until one exists.
export const OPERATING_RHYTHM = {
  Daily: [
    'Review overnight risk, cash and open issues once a fund and broker exist',
    'Clear the trade blotter and link notes to the journal',
    'Triage investor, compliance and service-provider queues',
    'Record any real decision in the audit trail',
  ],
  Weekly: [
    'Run the investment committee and update the trade pipeline',
    'Review liquidity, concentration and stress-test changes',
    'Publish the internal research note and update the restricted list',
    'Check capital-call and subscription-document progress',
  ],
  Monthly: [
    'Strike the NAV with the appointed administrator',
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

// Proposed access model. No live user account or fund seat exists.
export const ROLE_MATRIX = [
  { role: 'Admin', portfolio: true, investors: true, compliance: true, documents: true, settings: true },
  { role: 'Portfolio', portfolio: true, investors: false, compliance: false, documents: true, settings: false },
  { role: 'Risk', portfolio: true, investors: false, compliance: true, documents: true, settings: false },
  { role: 'Research', portfolio: true, investors: false, compliance: false, documents: true, settings: false },
  { role: 'Investors', portfolio: false, investors: true, compliance: false, documents: true, settings: false },
  { role: 'Compliance', portfolio: true, investors: true, compliance: true, documents: true, settings: false },
];

// No feed or provider is connected to this workspace.
export const INTEGRATIONS = [
  { id: 'int1', name: 'Market data', detail: 'Terminal feed and reference prices', status: 'Not connected' },
  { id: 'int2', name: 'Prime broker', detail: 'Positions, fills and cash', status: 'Not connected' },
  { id: 'int3', name: 'Fund administrator', detail: 'NAV, capital accounts and statements', status: 'Not connected' },
  { id: 'int4', name: 'Investor CRM', detail: 'Pipeline, contacts and activity', status: 'Not connected' },
  { id: 'int5', name: 'DocuSign', detail: 'Subscription and side-letter execution', status: 'Not connected' },
  { id: 'int6', name: 'Email', detail: 'Investor letters and capital-call notices', status: 'Not connected' },
];

/* ── Fund construction ────────────────────────────────────────────────
 * The portal is a planning workspace. A fund is a legal, regulatory,
 * fiduciary and operational stack. This tracker records the real work that
 * has not been done, so the interface cannot be mistaken for a live vehicle.
 * No item here is a live approval, licence, appointment or commitment.
 */

export const FUND_WORKSTREAMS = [
  { id: 'vehicle', label: 'Vehicle & domicile', short: 'Vehicle', desc: 'Entity, tax, governance and the fund’s legal home.' },
  { id: 'offering', label: 'Offering & investors', short: 'Offering', desc: 'PPM, LPA, subscriptions, eligibility and marketing perimeter.' },
  { id: 'mandate', label: 'Investment mandate', short: 'Mandate', desc: 'Strategy, risk limits, IC charter, valuation and trading authority.' },
  { id: 'providers', label: 'Service providers', short: 'Providers', desc: 'Administrator, auditor, prime broker, counsel, tax and compliance.' },
  { id: 'regulatory', label: 'Regulatory & compliance', short: 'Regulatory', desc: 'Registration or exemption, AML/KYC, ethics and filings.' },
  { id: 'operations', label: 'Operations & technology', short: 'Operations', desc: 'NAV, reconciliation, execution, treasury, cyber and continuity.' },
  { id: 'capital', label: 'Capital & banking', short: 'Capital', desc: 'Seed capital, bank accounts, calls, distributions and fees.' },
  { id: 'reporting', label: 'Reporting & audit', short: 'Reporting', desc: 'NAV packs, investor letters, audit, tax and board reporting.' },
  { id: 'evidence', label: 'Evidence & sign-off', short: 'Evidence', desc: 'Resolutions, agreements, opinions, certificates and attestations.' },
];

export const FUND_BUILD_GATES = [
  // Vehicle & domicile
  { id: 'bg01', workstream: 'vehicle', item: 'Approve fund vehicle and domicile', status: 'Decision needed', critical: true, owner: 'Board', evidence: 'No vehicle, tax or investor analysis', next: 'Commission a vehicle and domicile memo', target: 'Q1 2027' },
  { id: 'bg02', workstream: 'vehicle', item: 'Form the fund entity and general partner', status: 'Not started', critical: true, owner: 'Legal counsel', evidence: 'No entity formed', next: 'Instruct formation counsel after the domicile decision', target: 'Q1 2027' },
  { id: 'bg03', workstream: 'vehicle', item: 'Appoint directors, registered office and agent', status: 'Not started', critical: false, owner: 'COO', evidence: 'No appointments', next: 'Prepare director and registered-office schedule', target: 'Q1 2027' },
  { id: 'bg04', workstream: 'vehicle', item: 'Fund and investor tax analysis', status: 'Not started', critical: true, owner: 'Tax adviser', evidence: 'No tax memo', next: 'Scope fund, blocker and investor tax work', target: 'Q1 2027' },
  { id: 'bg05', workstream: 'vehicle', item: 'Confirm manager / adviser entity', status: 'Decision needed', critical: true, owner: 'Board', evidence: 'Delaware corporation exists; investment-adviser perimeter unresolved', next: 'Obtain US and local counsel view on advisory activity', target: 'Q1 2027' },
  { id: 'bg06', workstream: 'vehicle', item: 'Adopt fund governance documents', status: 'Not started', critical: false, owner: 'Legal counsel', evidence: 'No executed governance pack', next: 'Draft board, LPAC and delegation terms', target: 'Q2 2027' },
  // Offering & investors
  { id: 'bg07', workstream: 'offering', item: 'Private placement memorandum', status: 'Not started', critical: true, owner: 'Legal counsel', evidence: 'No offering document', next: 'Appoint counsel and commission the PPM', target: 'Q2 2027' },
  { id: 'bg08', workstream: 'offering', item: 'Limited partnership / fund agreement', status: 'Not started', critical: true, owner: 'Legal counsel', evidence: 'No fund agreement', next: 'Negotiate economics, governance and LPAC terms', target: 'Q2 2027' },
  { id: 'bg09', workstream: 'offering', item: 'Subscription and onboarding pack', status: 'Not started', critical: true, owner: 'IR + counsel', evidence: 'No subscription pack', next: 'Build subscription, tax and AML document set', target: 'Q2 2027' },
  { id: 'bg10', workstream: 'offering', item: 'Side-letter policy and templates', status: 'Not started', critical: false, owner: 'Legal counsel', evidence: 'No approved policy', next: 'Set most-favoured-nation and fee-break policy', target: 'Q2 2027' },
  { id: 'bg11', workstream: 'offering', item: 'Investor eligibility and marketing perimeter', status: 'Decision needed', critical: true, owner: 'Compliance', evidence: 'No jurisdictional marketing analysis', next: 'Map permitted investors and communications by market', target: 'Q1 2027' },
  { id: 'bg12', workstream: 'offering', item: 'Placement / distribution approach', status: 'Decision needed', critical: false, owner: 'Board', evidence: 'No placement agent or distribution decision', next: 'Compare direct, placement-agent and platform routes', target: 'Q2 2027' },
  // Investment mandate
  { id: 'bg13', workstream: 'mandate', item: 'Formal investment mandate and strategy memo', status: 'Not started', critical: true, owner: 'CIO', evidence: 'No formal mandate', next: 'Write the mandate, universe, constraints and capacity analysis', target: 'Q1 2027' },
  { id: 'bg14', workstream: 'mandate', item: 'Risk framework, limits and escalation', status: 'Not started', critical: true, owner: 'Head of Risk', evidence: 'No approved framework', next: 'Approve risk appetite and hard/soft limits', target: 'Q1 2027' },
  { id: 'bg15', workstream: 'mandate', item: 'Investment committee charter', status: 'Not started', critical: false, owner: 'CIO', evidence: 'No charter', next: 'Define quorum, minutes, conflicts and escalation', target: 'Q1 2027' },
  { id: 'bg16', workstream: 'mandate', item: 'Valuation policy', status: 'Not started', critical: true, owner: 'COO + Risk', evidence: 'No valuation policy', next: 'Document independent price sources and fair-value process', target: 'Q2 2027' },
  { id: 'bg17', workstream: 'mandate', item: 'Trading authority and broker list', status: 'Not started', critical: false, owner: 'CIO', evidence: 'No approved authorities', next: 'Set delegation, permitted instruments and broker approvals', target: 'Q2 2027' },
  // Service providers
  { id: 'bg18', workstream: 'providers', item: 'Fund administrator', status: 'Not started', critical: true, owner: 'COO', evidence: 'Not appointed', next: 'Run an RFP; require independent NAV and investor services', target: 'Q2 2027' },
  { id: 'bg19', workstream: 'providers', item: 'Auditor', status: 'Not started', critical: true, owner: 'Audit committee', evidence: 'Not appointed', next: 'Shortlist registered firms with fund experience', target: 'Q2 2027' },
  { id: 'bg20', workstream: 'providers', item: 'Prime broker and custodian', status: 'Not started', critical: true, owner: 'COO', evidence: 'Not appointed', next: 'Compare financing, custody, margin and counterparty terms', target: 'Q2 2027' },
  { id: 'bg21', workstream: 'providers', item: 'Fund legal counsel', status: 'Not started', critical: true, owner: 'Board', evidence: 'Not appointed', next: 'Appoint counsel in the fund domicile and manager jurisdiction', target: 'Q1 2027' },
  { id: 'bg22', workstream: 'providers', item: 'Tax adviser', status: 'Not started', critical: true, owner: 'CFO', evidence: 'Not appointed', next: 'Scope fund, manager and investor tax reporting', target: 'Q1 2027' },
  { id: 'bg23', workstream: 'providers', item: 'Compliance officer / consultant', status: 'Not started', critical: true, owner: 'Board', evidence: 'Not appointed', next: 'Define the CCO role and independence', target: 'Q1 2027' },
  { id: 'bg24', workstream: 'providers', item: 'D&O, E&O and cyber insurance', status: 'Not started', critical: false, owner: 'COO', evidence: 'No cover', next: 'Obtain indicative terms before launch', target: 'Q3 2027' },
  // Regulatory & compliance
  { id: 'bg25', workstream: 'regulatory', item: 'Adviser registration or exemption', status: 'Decision needed', critical: true, owner: 'Compliance', evidence: 'No regulatory perimeter opinion', next: 'Obtain a written registration/exemption analysis', target: 'Q1 2027' },
  { id: 'bg26', workstream: 'regulatory', item: 'AML / KYC programme', status: 'Not started', critical: true, owner: 'Compliance', evidence: 'No AML/KYC programme', next: 'Adopt risk-based CDD, EDD and recordkeeping', target: 'Q2 2027' },
  { id: 'bg27', workstream: 'regulatory', item: 'Sanctions and PEP screening', status: 'Not started', critical: true, owner: 'Compliance', evidence: 'No screening provider or controls', next: 'Select screening source and document escalation', target: 'Q2 2027' },
  { id: 'bg28', workstream: 'regulatory', item: 'Code of ethics and personal trading', status: 'Not started', critical: false, owner: 'Compliance', evidence: 'No adopted code or attestation cycle', next: 'Adopt code and personal-account dealing rules', target: 'Q2 2027' },
  { id: 'bg29', workstream: 'regulatory', item: 'Compliance manual and testing plan', status: 'Not started', critical: true, owner: 'Compliance', evidence: 'No compliance manual', next: 'Write procedures, testing calendar and evidence standards', target: 'Q2 2027' },
  { id: 'bg30', workstream: 'regulatory', item: 'Marketing and investor-communication review', status: 'Not started', critical: true, owner: 'Compliance', evidence: 'No review workflow', next: 'Set pre-approval, fair-and-balanced and recordkeeping rules', target: 'Q2 2027' },
  { id: 'bg31', workstream: 'regulatory', item: 'Regulatory filings calendar', status: 'Not started', critical: false, owner: 'Compliance', evidence: 'No calendar', next: 'Map Form PF, Form ADV, CFTC/NFA and local filings as applicable', target: 'Q2 2027' },
  // Operations & technology
  { id: 'bg32', workstream: 'operations', item: 'Fund accounting and NAV policy', status: 'Not started', critical: true, owner: 'COO + administrator', evidence: 'No fund accounting or NAV policy', next: 'Agree strike calendar, price sources, accruals and sign-off', target: 'Q2 2027' },
  { id: 'bg33', workstream: 'operations', item: 'Reconciliation and break management', status: 'Not started', critical: true, owner: 'Operations', evidence: 'No broker or administrator feed', next: 'Connect administrator and prime broker; define break SLA', target: 'Q3 2027' },
  { id: 'bg34', workstream: 'operations', item: 'Order management and execution controls', status: 'Not started', critical: true, owner: 'CIO + COO', evidence: 'No OMS/EMS or allocation policy', next: 'Select execution stack and document allocation controls', target: 'Q2 2027' },
  { id: 'bg35', workstream: 'operations', item: 'Treasury and cash controls', status: 'Not started', critical: true, owner: 'CFO', evidence: 'No bank or custody account', next: 'Set payment approvals, dual control and liquidity buffer', target: 'Q2 2027' },
  { id: 'bg36', workstream: 'operations', item: 'Cyber, privacy and data protection', status: 'Not started', critical: true, owner: 'CISO / counsel', evidence: 'Public security page is not a fund control', next: 'Complete fund-level cyber and privacy assessment', target: 'Q2 2027' },
  { id: 'bg37', workstream: 'operations', item: 'Business continuity and disaster recovery', status: 'Not started', critical: false, owner: 'COO', evidence: 'No tested BCP', next: 'Test recovery objectives, backups and manual fallback', target: 'Q3 2027' },
  { id: 'bg38', workstream: 'operations', item: 'Investor portal and access control', status: 'Not started', critical: false, owner: 'Product', evidence: 'No authenticated LP access', next: 'Build authenticated LP access, MFA and role entitlements', target: 'Q3 2027' },
  { id: 'bg39', workstream: 'operations', item: 'Audit log and record retention', status: 'Not started', critical: true, owner: 'COO + Compliance', evidence: 'Browser-local events only; no server-side log', next: 'Deploy tamper-evident, server-side retention', target: 'Q3 2027' },
  // Capital & banking
  { id: 'bg40', workstream: 'capital', item: 'Seed capital and founder commitment', status: 'Decision needed', critical: true, owner: 'Board', evidence: 'No committed seed capital', next: 'Decide seed amount, source and evidence', target: 'Q1 2027' },
  { id: 'bg41', workstream: 'capital', item: 'Operating and subscription bank accounts', status: 'Not started', critical: true, owner: 'CFO', evidence: 'No fund bank account', next: 'Select banking partner and complete onboarding', target: 'Q2 2027' },
  { id: 'bg42', workstream: 'capital', item: 'Capital call and distribution mechanics', status: 'Not started', critical: true, owner: 'COO', evidence: 'No capital-call mechanics', next: 'Document notices, funding windows, defaults and reconciliations', target: 'Q2 2027' },
  { id: 'bg43', workstream: 'capital', item: 'Fee waterfall and expense policy', status: 'Not started', critical: false, owner: 'CFO', evidence: 'No approved fee terms', next: 'Confirm management, incentive, hurdle and crystallization terms', target: 'Q2 2027' },
  { id: 'bg44', workstream: 'capital', item: 'FX and settlement arrangements', status: 'Not started', critical: false, owner: 'Treasury', evidence: 'No FX or settlement policy', next: 'Set permitted currencies, counterparties and settlement limits', target: 'Q3 2027' },
  // Reporting & audit
  { id: 'bg45', workstream: 'reporting', item: 'Monthly NAV pack', status: 'Not started', critical: true, owner: 'COO', evidence: 'No NAV pack', next: 'Agree administrator and auditor format', target: 'Q2 2027' },
  { id: 'bg46', workstream: 'reporting', item: 'Monthly investor letter', status: 'Not started', critical: false, owner: 'IR', evidence: 'No investor letter', next: 'Set review, approval and distribution controls', target: 'Q2 2027' },
  { id: 'bg47', workstream: 'reporting', item: 'Quarterly investor report', status: 'Not started', critical: false, owner: 'IR + Risk', evidence: 'No report pack', next: 'Define attribution, risk and portfolio commentary', target: 'Q3 2027' },
  { id: 'bg48', workstream: 'reporting', item: 'Annual audit', status: 'Not started', critical: true, owner: 'Audit committee', evidence: 'No audited accounts', next: 'Appoint auditor and agree first-year timetable', target: 'FY 2027' },
  { id: 'bg49', workstream: 'reporting', item: 'Investor tax reporting', status: 'Not started', critical: true, owner: 'Tax adviser', evidence: 'No tax reporting', next: 'Map K-1 / equivalent obligations by investor type', target: 'FY 2027' },
  { id: 'bg50', workstream: 'reporting', item: 'Regulatory reporting', status: 'Not started', critical: true, owner: 'Compliance', evidence: 'No filing calendar or data', next: 'Confirm applicable reports and owners', target: 'Q2 2027' },
  { id: 'bg51', workstream: 'reporting', item: 'Board and LPAC reporting', status: 'Not started', critical: false, owner: 'COO', evidence: 'No board pack', next: 'Set cadence, content and conflict disclosures', target: 'Q2 2027' },
  // Evidence & sign-off
  { id: 'bg52', workstream: 'evidence', item: 'Board resolutions and delegations', status: 'Not started', critical: true, owner: 'Board secretary', evidence: 'No fund resolutions', next: 'Adopt formation, launch and authority resolutions', target: 'Q1 2027' },
  { id: 'bg53', workstream: 'evidence', item: 'Executed service agreements', status: 'Not started', critical: true, owner: 'COO', evidence: 'No agreements', next: 'Negotiate and execute administrator, audit and broker terms', target: 'Q2 2027' },
  { id: 'bg54', workstream: 'evidence', item: 'Legal and tax opinions', status: 'Not started', critical: true, owner: 'Legal counsel', evidence: 'No opinions', next: 'Obtain formation, securities and tax opinions', target: 'Q2 2027' },
  { id: 'bg55', workstream: 'evidence', item: 'Insurance certificates', status: 'Not started', critical: false, owner: 'COO', evidence: 'No cover', next: 'Bind cover before accepting outside capital', target: 'Q3 2027' },
  { id: 'bg56', workstream: 'evidence', item: 'Compliance attestation and launch sign-off', status: 'Not started', critical: true, owner: 'CCO + Board', evidence: 'No launch sign-off', next: 'Run a formal launch readiness review', target: 'Q3 2027' },
];

export const LIVE_GATES = [
  { id: 'gate-1', label: 'Vehicle, domicile and tax', detail: 'Fund entity, GP, tax and governance are formed and documented.' },
  { id: 'gate-2', label: 'Offering and investor perimeter', detail: 'PPM, fund agreement and subscription pack are final; marketing is permitted.' },
  { id: 'gate-3', label: 'Mandate and risk framework', detail: 'Strategy, limits, valuation and trading authority are approved.' },
  { id: 'gate-4', label: 'Service providers', detail: 'Administrator, auditor, prime broker, counsel, tax and compliance are appointed.' },
  { id: 'gate-5', label: 'Regulatory and AML programme', detail: 'Registration or exemption, AML/KYC, sanctions and ethics controls are live.' },
  { id: 'gate-6', label: 'Operations and technology', detail: 'NAV, reconciliation, execution, treasury, cyber and continuity are tested.' },
  { id: 'gate-7', label: 'Capital and banking', detail: 'Seed capital, bank accounts, calls, distributions and fees are operational.' },
  { id: 'gate-8', label: 'Reporting and audit', detail: 'NAV packs, investor reports, audit and tax reporting are scheduled.' },
  { id: 'gate-9', label: 'Evidence and sign-off', detail: 'Resolutions, agreements, opinions and launch attestations are on file.' },
];
