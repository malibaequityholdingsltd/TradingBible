# Mastercard card-programme blueprint

**Entity:** TradingBible Holdings, Inc. (filed name: TradingBible Holdings. Inc.)  
**Prepared:** 2 December 2026  
**Classification:** Internal — confidential. Not an application, approval, partnership announcement or offer.  
**Scope:** Evaluate and prepare a TradingBible-branded debit-card programme through an approved issuer/BIN sponsor and processor. This memo does not authorise card issuance, customer onboarding, marketing claims or network use.

---

## 1. Decision summary

TradingBible should pursue **Route A: an issuer/BIN-sponsor partnership**, not direct Mastercard membership. The company is a Delaware technology company with a working wallet interface and card-product design, but it is **not** a bank, licensed issuer, e-money institution or Mastercard participant.

The correct next step is a controlled readiness process:

1. Fix the entity and market perimeter.
2. Select a licensed issuer/BIN sponsor and issuer processor.
3. Complete the programme application with corporate, compliance, technical and commercial evidence.
4. Integrate issuer authorisation and settlement into the existing wallet ledger.
5. Pilot a virtual card in a sandbox, then a limited production pilot, before any physical card.

No production cardholder, card or Mastercard-branded asset should be created until the issuer and programme are approved in writing.

---

## 2. Corrected current state

The earlier premise — “TradingBible already has wallets and debit cards” — is only partly true. The distinction matters because it determines the partner, application and integration path.

| Capability | Actual status | Evidence / limitation |
|---|---|---|
| Wallet interface and ledger records | **Built** | `/app/wallet` includes balances, funding records, withdrawals, transfers, statements and crypto tracking. Production funding and payouts depend on provider activation and are not verified for every member. |
| Card product design | **Preview only** | Virtual and physical card designs, controls and an interest-request flow exist. Every production card is labelled `Not issued`; no PAN, expiry, CVV, balance or cardholder identity is generated. |
| Sandbox card issuance | **Test only** | A Lithic sandbox integration can create and close virtual test cards for administrators when enabled. Test cards carry no funds, and PAN/CVV are never stored or returned. |
| Production issuer / BIN sponsor | **Not appointed** | No approved production issuer, BIN sponsor or programme manager. |
| Production processor | **Not appointed** | No production issuer-processor credentials, programme IDs, card-product IDs or webhook signing secret. |
| Cardholder KYC/AML | **Platform KYC exists; card programme KYC not approved** | Cardholder terms, fee disclosures, complaint handling and programme-level AML controls are not in place. |
| Funding / settlement | **Not approved** | No card-funding, custody, settlement, reversal or reconciliation arrangement with an issuer. |
| Network partnership | **None announced** | No Mastercard or other network partnership, programme approval or endorsement exists. |

**Implication:** the product can show a card *design* and collect *interest*, but it cannot process a real card transaction. The wallet ledger must not be treated as a card authorisation system until an issuer integration is live.

---

## 3. The four intake answers

These are the answers to the four questions at the end of the supplied Mastercard blueprint.

### 3.1 What is the status of the TradingBible wallet?

**Built into the website; production financial infrastructure is not fully activated.** The member wallet interface, ledger records, statements, transfer flows and crypto tracking exist. Production funding, payouts and live balances depend on payment-provider activation and are not represented as universally live. Do not describe the wallet as a deposit account or stored-value facility.

### 3.2 What is the status of the debit cards?

**Card designs and functionality are built into the website, but no card is issued.** The UI shows virtual and physical product designs, card controls and an interest-request flow. A Lithic sandbox integration can create test cards for administrators. There is no production card, no real cardholder, no live balance and no usable PAN.

### 3.3 Who currently issues or processes the debit cards?

**No production issuer or processor yet.** Lithic is used only in sandbox. Stripe Issuing remains an alternative because Stripe is already integrated for billing. Neither is an approved production card programme.

### 3.4 Which markets should TradingBible serve?

**Board direction (2 December 2026): all markets, sequenced by licensing readiness.** The ambition is global; the permission is not. No market may be described as live, available or licensed until an approved issuer/BIN sponsor, processor, local counsel opinion and the required regulatory permissions exist for that market.

The United States and Nigeria remain active workstreams, not an exclusive list. Each market needs its own issuing arrangement, consumer-protection analysis, KYC/AML controls, funding and settlement model. Do not assume one issuer or BIN sponsor can support every market, and do not use “global” in customer-facing copy as a substitute for market-by-market approvals.

---

## 4. Why an issuer/BIN sponsor, not direct membership

Mastercard is a payment network and technology provider. Registering on a Mastercard website does not make a company an issuer or grant network access. A card programme normally needs three separate functions:

1. **BIN sponsorship / network access** — a licensed Mastercard participant.
2. **Issuer processing** — authorisation, clearing, settlement, disputes and card lifecycle.
3. **Programme management** — cardholder onboarding, terms, controls, customer service and reconciliation.

For TradingBible, the practical route is a white-label or co-branded programme with a licensed bank/issuer and an approved processor. Direct Mastercard issuing membership is a later option only if the company obtains the required regulated status, operational capability and network approvals.

### Partner evaluation criteria

Score each candidate on:

- Licence and programme scope in the target market.
- BIN sponsorship and network access.
- Issuer-processing capability and uptime.
- KYC/AML, sanctions and fraud controls.
- Cardholder terms, fee disclosure and complaint handling.
- Funding, settlement, reversal and refund mechanics.
- API quality, sandbox access and webhook reliability.
- Tokenisation, 3-D Secure and mobile-wallet support.
- Commercial model: programme fees, per-card fees, transaction fees, minimums and FX.
- Exit, portability and data-ownership terms.
- References from comparable fintech programmes.

Do not select a partner on price alone. A cheap programme that cannot support reconciliation, disputes or local licensing is an operational and regulatory liability.

---

## 5. Market structure: Delaware is not a licence

TradingBible Holdings, Inc. is incorporated in Delaware. That establishes corporate domicile and limited liability; it does **not** authorise the company to issue cards, operate a stored-value wallet, take deposits or provide payment services in any country.

| Question | Delaware incorporation | Market where services are offered |
|---|---|---|
| What it establishes | Corporate existence, governing law and limited liability | Permission to provide specific financial services to customers in that market |
| What it does not establish | A bank, issuer, e-money or payment licence | Network access, programme approval or card issuance |
| Who approves | Delaware Division of Corporations (corporate filings) | Local regulator plus a licensed issuer/BIN sponsor and processor |
| Current TradingBible status | Formed 28 October 2026; file no. 10821679; good standing 3 November 2026 | All markets is the board direction; no market has a financial-services licence or an approved card programme. US and Nigeria are active workstreams, not an exclusive list. |
| Card issuance | Not authorised by incorporation | Requires an approved issuer, programme and local permissions |

### Market sequencing

“All markets” is a direction, not a launch plan. The sequence should be evidence-led:

1. **Readiness screen.** For each candidate market, record local licensing perimeter, issuer/BIN-sponsor appetite, processor coverage, currency and settlement support, KYC/AML feasibility and consumer-protection requirements.
2. **First-wave selection.** Approve the first market only when an issuer/BIN sponsor, processor and local counsel can support it in writing.
3. **Market-by-market launch.** Repeat the same evidence pack for each subsequent market. Do not reuse a US approval as evidence of permission elsewhere.
4. **Public language.** Say “all markets is the direction; availability is market-by-market and not yet live.” Never imply global availability before it exists.

### United States (active workstream)

- A US programme requires an approved issuer/BIN sponsor and compliance with applicable federal and state consumer-financial, AML, sanctions, privacy and disclosure rules.
- The issuer, not TradingBible, would hold the regulated issuing relationship unless TradingBible obtains its own licences.
- State money-transmission, stored-value and lending analysis depends on the actual wallet and funding model.

### Nigeria (active workstream)

- The Central Bank of Nigeria regulates payment service providers, mobile money operators and e-money issuance separately.
- A Delaware company, a US EIN or a Mastercard partnership does not replace local authorisation.
- A Nigeria programme may require a local licensed partner, local consumer terms, local settlement and separate KYC/AML controls.
- Do not market Nigerian card services until the local structure and approvals are confirmed in writing.

### All other markets

Treat every additional country as a separate workstream, even under an all-markets direction. The board ambition does not create a licence, a partner or a live product. Do not use “global” in customer-facing copy unless the issuer, programme and local permissions actually support global availability.

---

## 6. Workstream and gates

| Phase | Deliverable | Gate / evidence | Status |
|---|---|---|---|
| 0 | Board-approved market and entity perimeter | Board resolution recording the all-markets direction, the first-wave sequencing criteria, operating entity, risk appetite and spend authority | Open |
| 1 | Issuer/BIN sponsor and processor shortlist | Scored shortlist, term sheets, licence evidence and reference calls | Not started |
| 2 | Regulatory and compliance assessment | Counsel memo per market; AML/CFT, sanctions, privacy, consumer-protection and e-money analysis | Not started |
| 3 | Programme application | Corporate records, EIN, beneficial ownership, business plan, volumes, KYC/AML, fraud, data security and funding evidence | Not started |
| 4 | Technical integration | Issuer API, authorisation holds, clearing, settlement, reversal, refund, webhook and reconciliation design | Designed only |
| 5 | Cardholder terms and disclosures | Approved terms, fees, privacy, complaint handling and cardholder agreement | Not started |
| 6 | Sandbox certification | End-to-end test cases for authorisation, decline, reversal, refund, freeze, lost/stolen and replacement | Partial (Lithic sandbox) |
| 7 | Limited production pilot | Virtual card, capped cardholders, monitored funding and reconciliation | Not started |
| 8 | Physical card launch | Production programme approval, card fulfilment, activation and support | Not started |
| 9 | Wallets and tokenisation | Apple Pay / Google Pay / network tokenisation only where issuer and market support it | Not started |
| 10 | Rewards and additional services | Commercially approved rewards, cashback, transfers and loyalty | Not started |

**No phase may be skipped because a vendor says it is “fast.”**

---

## 7. Application package checklist

### Corporate

- [ ] Certificate of incorporation and certified copy.
- [ ] Certificate of good standing (3 November 2026; refresh before submission).
- [ ] Certificate of correction for the filed-name discrepancy, if required by the partner.
- [ ] EIN notice (CP 575 or 147C) — **not yet issued**.
- [ ] Adopted bylaws, stock ledger and cap table.
- [ ] Board resolution authorising the card programme and named signatories.
- [ ] Beneficial-ownership and control-person details.
- [ ] Registered-agent and principal-place-of-business evidence.
- [ ] Trademark ownership/assignment evidence for the TradingBible marks.

### Compliance

- [ ] Market-by-market regulatory perimeter memo.
- [ ] AML/CFT and sanctions policy.
- [ ] KYC/KYB and customer-risk-rating procedure.
- [ ] Transaction monitoring and suspicious-activity escalation.
- [ ] Fraud prevention and chargeback/dispute procedure.
- [ ] Consumer complaint handling and error-resolution procedure.
- [ ] Privacy notice, data-processing records and retention policy.
- [ ] Information-security programme and incident-response plan.
- [ ] Vendor and outsourcing risk assessment.
- [ ] Cardholder terms, fee schedule and required disclosures.

### Commercial

- [ ] Product specification: virtual, physical, controls, limits, FX and funding.
- [ ] Target customer segments and eligibility.
- [ ] Expected cardholders, transaction volumes, average ticket and seasonality.
- [ ] Funding model and source of funds.
- [ ] Revenue model and programme cost model.
- [ ] Customer-support model and service levels.
- [ ] Launch markets, currencies and restricted countries.
- [ ] Marketing and brand-use approval process.

### Technical

- [ ] Issuer API integration and sandbox certification.
- [ ] Authorisation hold and ledger-reservation design.
- [ ] Clearing, settlement, reversal and refund reconciliation.
- [ ] Idempotency and duplicate-transaction handling.
- [ ] Webhook signature verification and replay protection.
- [ ] Card lifecycle: create, activate, freeze, unfreeze, replace, close.
- [ ] PAN/CVV handling: never store; use issuer-hosted or tokenised flows.
- [ ] 3-D Secure and tokenisation where supported.
- [ ] Audit logs, access controls and segregation of duties.
- [ ] Disaster recovery and reconciliation reporting.

---

## 8. Technical architecture requirements

The existing wallet ledger and the card issuer's authorisation records must reconcile. The frontend must never deduct a wallet balance because a card screen says a transaction succeeded.

Minimum flow:

1. Customer requests a card; issuer performs or confirms KYC.
2. Issuer provisions a card and returns only a token or masked reference.
3. Customer funds an eligible account through an approved rail.
4. A card authorisation creates a hold against the ledger using the issuer's authoritative record.
5. Clearing and settlement post the final amount; reversals and refunds post separately.
6. A daily reconciliation compares issuer records, ledger entries and settlement reports.
7. Exceptions are queued for operations review; they are not silently written off.

Required controls:

- Idempotency keys on every create/update call.
- Signed webhooks with replay protection.
- No PAN, CVV or full track data in logs, analytics or support tickets.
- Separate production and sandbox credentials.
- Role-based access for card controls and manual adjustments.
- Audit trail for every card, limit, freeze and adjustment action.
- Customer-visible transaction history sourced from the issuer, not a local guess.

---

## 9. Commercial model (categories only)

Do not publish prices or revenue projections until a partner provides a term sheet. The programme may include:

- One-time programme setup or implementation fee.
- Per-card issuance fee (virtual and physical).
- Per-transaction or authorisation fee.
- Monthly programme/platform minimum.
- FX and cross-border fees.
- Chargeback, dispute and replacement fees.
- KYC/identity-verification cost per cardholder.
- Card fulfilment and shipping cost.
- Customer-support cost.
- Fraud losses and reserve requirements.
- Network and BIN-sponsor fees.

Revenue options to evaluate:

- Interchange share, if the programme structure permits it.
- Subscription bundle including card benefits.
- FX margin, subject to disclosure and local rules.
- Rewards/cashback funded by commercial arrangements.
- B2B card programmes for teams, academies or prop firms.
- Premium card tiers with approved benefits.

No revenue line is “signed” until a partner contract and pricing schedule are executed.

---

## 10. Public messaging rules

The public `TradingBible Financial` page must stay factual. It may say:

- The wallet interface and card designs exist in the product.
- No production card is issued.
- No issuer, BIN sponsor or card-network partnership is announced.
- Delaware incorporation is not a financial-services licence.
- US and Nigeria are under assessment; availability depends on local approval.
- Registering interest is not a card application or approval.

It must not say or imply:

- “TradingBible Mastercard” or any network partnership before written approval.
- “Cards are available,” “apply now,” “get your card,” or a launch date.
- A live card balance, card number, cashback rate or rewards programme.
- Apple Pay, Google Pay or wallet provisioning is live.
- Wallet balances are insured, guaranteed or deposit-protected.
- A card programme is approved, pending only technical work.
- Any revenue, sponsorship or investor commitment from a card programme.

Use “proposed,” “under assessment,” “not issued” and “requires an approved issuer” wherever the status is uncertain.

---

## 11. 30 / 60 / 90 plan

### First 30 days

- Obtain board approval for target markets and spend authority.
- Refresh corporate records and apply for the EIN.
- Confirm the exact filed name and whether a certificate of correction is needed before applications.
- Write the market-perimeter memo with counsel.
- Build the issuer/BIN-sponsor scorecard and request term sheets.
- Confirm wallet funding, settlement and reconciliation gaps.

### Days 31–60

- Select a preferred issuer/BIN sponsor and processor, subject to diligence.
- Complete the programme application and compliance questionnaire.
- Agree the product specification and cardholder journey.
- Design the authorisation, hold, settlement, reversal and refund flows.
- Draft cardholder terms and fee disclosures with counsel.

### Days 61–90

- Complete sandbox certification against the agreed test matrix.
- Run a limited virtual-card pilot with capped users and monitored funding.
- Reconcile every pilot transaction and resolve exceptions.
- Decide whether to proceed to a physical-card launch.
- Publish only the facts that the pilot and approvals support.

---

## 12. Open decisions

| Decision | Owner | Needed before |
|---|---|---|
| Target markets: US, Nigeria, both, or another sequence | Board | Partner shortlist and licensing memo |
| Operating entity for the programme | Board / counsel | Application |
| Issuer/BIN sponsor and processor | Board / finance | Application |
| Wallet funding and settlement model | Finance / product | Technical integration |
| Cardholder KYC provider and risk appetite | Compliance | Pilot |
| Fee and revenue model | Finance | Cardholder terms |
| Brand and network-use approval | Legal / marketing | Any public use of network marks |
| Pilot size and success criteria | Product / risk | Production pilot |

---

## 13. Source resources

Use the official Mastercard resources for current programme requirements. Verify every link, eligibility rule and fee before relying on it.

- Mastercard fintech and card-issuance pages.
- Mastercard Product Express.
- Mastercard Engage partner directory.
- Mastercard Developers API documentation.
- Mastercard Move, Wallet Services, Wallet Pay, Gateway, MDES and Identity Check product pages.
- Mastercard Start Path.
- Central Bank of Nigeria payment-service and mobile-money frameworks.
- Local counsel and the selected issuer's programme documentation.

The supplied blueprint is a research input, not a Mastercard commitment. No application has been submitted and no partner has been contacted.

---

## 14. Immediate next action

Ask the board to confirm the target-market sequence and authorise a capped readiness budget. Without that decision, partner conversations cannot be scoped and the company should not represent a card programme as imminent.
