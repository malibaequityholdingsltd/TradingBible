import React from 'react';
import {
  AlertTriangle, ArrowLeftRight, ArrowRight, Banknote, Building2, CheckCircle2,
  ChevronDown, Clock3, CreditCard, FileText, Gift, Globe2, KeyRound, Landmark,
  Lock, ReceiptText, RefreshCw, Scale, ShieldCheck, Smartphone, Users, Wallet, X,
} from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import {
  CARD_CONTROLS, CARD_JOURNEY, FINANCIAL_ENTITY, FINANCIAL_FAQ, FINANCIAL_MODULES,
  FINANCIAL_STATUS, JURISDICTION_ROWS, NOT_CLAIMED,
} from '@/lib/financialProfile';

const ICONS = {
  AlertTriangle, ArrowLeftRight, ArrowRight, Banknote, Building2, CheckCircle2,
  ChevronDown, Clock3, CreditCard, FileText, Gift, Globe2, KeyRound, Landmark,
  Lock, ReceiptText, RefreshCw, Scale, ShieldCheck, Smartphone, Users, Wallet, X,
};

const TONE = {
  green: 'var(--ex-up)',
  blue: 'var(--ex-info)',
  amber: 'var(--ex-warning)',
  red: 'var(--ex-down)',
  muted: 'var(--ex-muted)',
};

function toneStyle(tone = 'amber') {
  const color = TONE[tone] || TONE.amber;
  return {
    color,
    borderColor: `color-mix(in srgb, ${color} 30%, transparent)`,
    background: `color-mix(in srgb, ${color} 10%, transparent)`,
  };
}

function StatusPill({ children, tone = 'amber' }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em]"
      style={toneStyle(tone)}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function IconBox({ name, className = '' }) {
  const Icon = ICONS[name] || ShieldCheck;
  return (
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37] ${className}`}>
      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
    </span>
  );
}

function StatusTile({ item }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">{item.label}</span>
        <StatusPill tone={item.tone}>{item.value}</StatusPill>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#8e8e93]">{item.note}</p>
    </Card>
  );
}

export default function FinancialServicesPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="TradingBible Financial · Proposed module"
        title={<>A wallet and card experience, <span className="tb-gold-text">built on disclosed limits.</span></>}
        description="TradingBible Financial is the proposed wallet and card module for TradingBible. The wallet interface, ledger records, statements and card designs exist in the product. No production card is issued, no issuer or BIN sponsor is appointed, and no card-network partnership is announced."
        meta={['Wallet interface built', 'Cards not issued', 'No issuer appointed', 'Delaware is not a licence']}
        actions={(
          <>
            <GoldButton to="/app/wallet" className="justify-center">Open the wallet <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/contact?topic=card" className="justify-center">Card enquiry</GhostButton>
          </>
        )}
      >
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Wallet interface', 'Built', 'blue'],
            ['Production cards', 'Not issued', 'red'],
            ['Issuer / BIN sponsor', 'Not appointed', 'red'],
            ['Corporate domicile', 'Delaware ≠ licence', 'amber'],
          ].map(([label, value, tone]) => (
            <div key={label} className="rounded-xl border border-[#d4af37]/12 bg-[#d4af37]/[0.035] px-3 py-2.5">
              <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">{label}</div>
              <div className="mt-1 text-xs font-semibold" style={{ color: TONE[tone] }}>{value}</div>
            </div>
          ))}
        </div>
      </PublicPageHead>

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[#f5f5f7]">Delaware incorporation is not a financial-services licence.</span>{' '}
          {FINANCIAL_ENTITY.legalName} (the filed name; intended commercial form: {FINANCIAL_ENTITY.preferredName}; a certificate of correction is pending) is a Delaware stock corporation (file no. {FINANCIAL_ENTITY.fileNumber}). That corporate status does not authorise wallet, stored-value, e-money or card issuance in the United States, Nigeria or any other market. Financial services may be offered only where the operating entity and its licensed partners hold the required approvals. The board direction is all markets, sequenced by licensing readiness. No card programme is live.
        </PublicNotice>
      </div>

      <PublicSection
        eyebrow="Current state"
        title="What exists today — and what does not."
        sub="The product can show a card design and collect interest. It cannot process a real card transaction. Those are different milestones."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FINANCIAL_STATUS.map((item) => <StatusTile key={item.label} item={item} />)}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-[#8e8e93]">
          Card designs are product illustrations, not issued instruments. The wallet is not a bank deposit account. Any future card programme requires an approved issuer, processor, KYC/AML, funding, cardholder terms and local permissions.
        </p>
      </PublicSection>

      <PublicSection
        eyebrow="Proposed experience"
        title="One interface. Six honest statuses."
        sub="The module is designed around the wallet, cards, transfers, transactions, security and rewards. Each part is labelled by what is actually available."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FINANCIAL_MODULES.map((item) => (
            <Card key={item.title} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <IconBox name={item.icon} />
                <StatusPill tone={item.tone}>{item.status}</StatusPill>
              </div>
              <h3 className="mt-3 text-base font-semibold text-[#f5f5f7]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{item.body}</p>
              <ul className="mt-3 space-y-1.5">
                {item.points.map((point) => (
                  <li key={point} className="flex gap-2 text-[11px] leading-relaxed text-[#aeaeb2]">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#d4af37]" />
                    {point}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Jurisdiction"
        title="Two questions. One company. No shortcuts."
        sub="A Delaware certificate answers who the company is. It does not answer where the company may provide financial services."
      >
        <div className="grid gap-3">
          {JURISDICTION_ROWS.map((row) => (
            <div key={row.question} className="rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#d4af37]">{row.question}</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">
                    <Building2 className="h-3.5 w-3.5" aria-hidden /> Delaware incorporation
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ex-text-2)]">{row.corporate}</p>
                </div>
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">
                    <Globe2 className="h-3.5 w-3.5" aria-hidden /> Where services are offered
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ex-text-2)]">{row.market}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.045] p-4">
          <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#d4af37]">Board direction · 2 December 2026</div>
          <p className="mt-1.5 max-w-4xl text-xs leading-relaxed text-[#aeaeb2]">
            All markets, sequenced by licensing readiness. The ambition is global; the permission is not. No market is live, available or licensed until an approved issuer/BIN sponsor, processor, local counsel opinion and the required regulatory permissions exist for that market.
          </p>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <Landmark className="h-4 w-4 text-[#d4af37]" />
              <h3 className="text-sm font-semibold text-[#f5f5f7]">United States</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8e8e93]">
              An active workstream, not an exclusive list. A US programme would require an approved issuer/BIN sponsor and compliance with applicable federal and state consumer-financial, AML, sanctions, privacy and disclosure rules. State money-transmission and stored-value analysis depends on the final wallet and funding model.
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <Landmark className="h-4 w-4 text-[#d4af37]" />
              <h3 className="text-sm font-semibold text-[#f5f5f7]">Nigeria</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8e8e93]">
              An active workstream, not an exclusive list. The Central Bank of Nigeria regulates payment service providers, mobile money operators and e-money issuance separately. A Delaware company, a US EIN or a network partnership does not replace local authorisation. A Nigerian programme may require a locally licensed partner, local terms, local settlement and separate KYC/AML controls.
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <Globe2 className="h-4 w-4 text-[#d4af37]" />
              <h3 className="text-sm font-semibold text-[#f5f5f7]">All other markets</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8e8e93]">
              Each additional market is its own workstream. A market enters the first wave only when an issuer/BIN sponsor, processor and local counsel can support it in writing. Do not treat the all-markets direction as global availability.
            </p>
          </Card>
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Programme path"
        title="How a card would actually be issued."
        sub="The sequence is deliberately conservative. No step is skipped because a vendor says it is fast."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARD_JOURNEY.map((item) => (
            <Card key={item.step} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono text-[11px] font-bold text-[#d4af37]">{item.step}</span>
                <StatusPill tone={item.tone}>{item.status}</StatusPill>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-[#f5f5f7]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{item.body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Controls"
        title="The controls are the product."
        sub="A card programme is not a screen. It is authorisation, settlement, reconciliation, disputes and market permissions working together."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CARD_CONTROLS.map((item) => (
            <Card key={item.title} className="p-5">
              <IconBox name={item.icon} />
              <h3 className="mt-3 text-sm font-semibold text-[#f5f5f7]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{item.body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Disclosure"
        title="What this page does not claim."
        sub="These are not footnotes. They are the boundary of the product today."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {NOT_CLAIMED.map((item) => (
            <div key={item} className="flex gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] px-3.5 py-3">
              <X className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-down)]" aria-hidden />
              <span className="text-xs leading-relaxed text-[var(--ex-text-2)]">{item}</span>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Questions"
        title="The short answers."
        sub="If a claim is not supported by an approved programme, it is not made here."
      >
        <div className="grid gap-2 lg:grid-cols-2">
          {FINANCIAL_FAQ.map((item) => (
            <details key={item.q} className="group rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--ex-text)]">
                {item.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-[#d4af37] transition group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ex-text-2)]">{item.a}</p>
            </details>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Next step"
        title="Use the wallet. Do not mistake a design for an issued card."
        body="Eligible signed-in members can open the wallet, review the card designs and register interest. A card is issued only after an approved programme, identity verification and funding are in place."
        primaryTo="/app/wallet?tab=cards"
        primary="Open the wallet"
        secondaryTo="/contact?topic=card"
        secondary="Ask about the programme"
      />

      <div className="mx-auto w-full max-w-[110rem] px-5 pb-16 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--ex-line)] pt-4 text-[10px] leading-relaxed text-[#8e8e93]">
          <span className="inline-flex items-center gap-1.5"><Building2 className="h-3 w-3" aria-hidden /> {FINANCIAL_ENTITY.legalName} · {FINANCIAL_ENTITY.jurisdiction} · file no. {FINANCIAL_ENTITY.fileNumber}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" aria-hidden /> Status reviewed 2 December 2026</span>
          <span className="inline-flex items-center gap-1.5"><AlertTriangle className="h-3 w-3" aria-hidden /> Not an offer, card application or financial-services licence.</span>
        </div>
      </div>
    </PublicSiteShell>
  );
}
