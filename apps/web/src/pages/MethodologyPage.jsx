import React from 'react';
import {
  ArrowRight, Clock3, Database, Layers, ShieldCheck, X,
} from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import { CORRECTIONS } from '@/lib/corrections';
import { DATA_SOURCES } from '@/lib/dataSources';

const LABELS = [
  {
    icon: ShieldCheck,
    title: 'Live',
    tone: 'green',
    body: 'A connected source is returning the displayed value, and the page shows an as-of time, source and refresh state. “Live” is never used for a seeded dashboard or a design mock.',
  },
  {
    icon: Clock3,
    title: 'Delayed or reference',
    tone: 'blue',
    body: 'A vendor, public dataset or reference source is displayed with its delay, timestamp and attribution. A delayed quote is not described as real-time.',
  },
  {
    icon: Layers,
    title: 'Illustrative or demo',
    tone: 'amber',
    body: 'Seeded data exists to exercise a workflow. It is labelled as illustrative, is not a track record and is never used to imply an investor, fund, card or licence exists.',
  },
  {
    icon: X,
    title: 'Proposed or not live',
    tone: 'red',
    body: 'No entity, licence, issuer, partner, approval or production record exists. The page states the gap rather than filling it with a placeholder claim.',
  },
];

const SOURCE_TIERS = [
  {
    tier: '01',
    source: 'Exchange, regulator, central bank, issuer or administrator',
    use: 'Prices, rules, filings, official rates, card authorisations, NAV and statements.',
    control: 'Authoritative when the record matches the instrument, date and field. The source and as-of time are retained.',
  },
  {
    tier: '02',
    source: 'Licensed market-data vendor or broker API',
    use: 'Quotes, reference data, calendars and portfolio positions.',
    control: 'Displayed with provider attribution and delay. A vendor value is not relabelled as an exchange value.',
  },
  {
    tier: '03',
    source: 'Public filings, company reports and official statistics',
    use: 'Research context, hedge-fund data, macro series and long-horizon comparisons.',
    control: 'Linked to the primary document where possible. Estimates are marked as estimates.',
  },
  {
    tier: '04',
    source: 'User-provided journal, watchlist or portfolio data',
    use: 'Member records and workflow demonstrations.',
    control: 'Treated as user data, not market data. It is never presented as verified performance.',
  },
];

const COVERAGE = [
  { area: 'Terminal and charting', status: 'Limited / connected', tone: 'amber', body: 'Charts and tools operate on available market feeds. A provider outage or delayed feed is shown as a data state, not hidden.' },
  { area: 'Economic calendar', status: 'Reference', tone: 'blue', body: 'Event times and consensus values come from public or licensed reference sources and carry a timestamp.' },
  { area: 'Hedge-fund data', status: 'Public filings only', tone: 'amber', body: 'No live fund AUM, audited track record or private investor data is claimed. TradingBible Capital is proposed and has no fund vehicle.' },
  { area: 'Wallet and cards', status: 'Interface built; no production card', tone: 'red', body: 'Ledger records and card designs exist. No issuer/BIN sponsor, production card, live card balance or network partnership exists.' },
  { area: 'Academy and research', status: 'Editorial', tone: 'blue', body: 'Educational content is explanatory, not personalised advice or a promise of results. Sources and assumptions accompany quantitative examples.' },
  { area: 'AI-generated insight', status: 'Assisted, not a source', tone: 'amber', body: 'Generated observations are labelled and must point back to the underlying data. The model is not treated as an authoritative market record.' },
];

const NON_CLAIMS = [
  'No fund AUM, audited track record, investor commitment or valuation is invented.',
  'No Mastercard or other network partnership, issuer appointment or card programme is announced.',
  'No production card, live card balance, PAN, CVV or activation state is displayed.',
  'No live wallet balance is represented as an insured bank deposit.',
  'No sponsorship, affiliate commission or programme acceptance is treated as signed revenue.',
  'No market is described as live or licensed until the required approvals exist.',
];

function formatCorrectionDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function ToneDot({ tone = 'amber' }) {
  const color = tone === 'green' ? 'var(--ex-up)' : tone === 'red' ? 'var(--ex-down)' : tone === 'blue' ? 'var(--ex-info)' : 'var(--ex-warning)';
  return <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />;
}

export default function MethodologyPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Research & data standards"
        title={<>Evidence first. <span className="tb-gold-text">Marketing second.</span></>}
        description="TradingBible publishes market tools, research and product status. This page records how we label data, where it comes from, what we refuse to invent and how we separate a working interface from a live financial product."
        meta={['Source hierarchy', 'Timestamps required', 'Demo labelled', 'No invented claims']}
        actions={(
          <>
            <GoldButton to="/hedge-funds" className="justify-center">Hedge funds <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/financial" className="justify-center">Financial status</GhostButton>
          </>
        )}
      >
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Evidence', 'Source + time', 'green'],
            ['Demo', 'Clearly labelled', 'amber'],
            ['Proposed', 'Gap stated', 'red'],
            ['Corrections', 'Recorded', 'blue'],
          ].map(([label, value, tone]) => (
            <div key={label} className="rounded-xl border border-[#d4af37]/12 bg-[#d4af37]/[0.035] px-3 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">
                <ToneDot tone={tone} /> {label}
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--ex-text)]">{value}</div>
            </div>
          ))}
        </div>
      </PublicPageHead>

      <PublicSection
        eyebrow="The four labels"
        title="Every number should tell you what it is."
        sub="The label is part of the data. A demo dashboard is not a track record, and a delayed quote is not a live price."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {LABELS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]">
                    <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ex-line)] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">
                    <ToneDot tone={item.tone} /> {item.title}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ex-text-2)]">{item.body}</p>
              </Card>
            );
          })}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Source hierarchy"
        title="Authoritative where it matters. Attributed everywhere else."
        sub="A higher tier does not make every field correct, but it tells the reader what kind of evidence is behind the value."
      >
        <div className="overflow-hidden rounded-xl border border-[var(--ex-line)]">
          <div className="hidden grid-cols-[52px_1.05fr_1.1fr_1.35fr] gap-3 border-b border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-4 py-3 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[var(--ex-muted)] sm:grid">
            <span>Tier</span><span>Source</span><span>Used for</span><span>Control</span>
          </div>
          {SOURCE_TIERS.map((item) => (
            <div key={item.tier} className="grid gap-2 border-b border-[var(--ex-line)] px-4 py-4 last:border-0 sm:grid-cols-[52px_1.05fr_1.1fr_1.35fr] sm:gap-3">
              <div className="font-mono text-[10px] font-bold text-[#d4af37]">{item.tier}</div>
              <div>
                <div className="text-xs font-semibold text-[var(--ex-text)]">{item.source}</div>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--ex-text-2)]">{item.use}</p>
              <p className="text-[11px] leading-relaxed text-[var(--ex-muted)]">{item.control}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-[var(--ex-muted)]">
          Social posts, anonymous screenshots and unattributed claims are not a source tier. They may be linked as context, but they do not become a market record.
        </p>
      </PublicSection>

      <PublicSection
        eyebrow="Data-source register"
        title="A source is named, not implied."
        sub="The public register records coverage, status, delay and access for each feed. A connection is not a partnership, a licence or a promise of execution."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DATA_SOURCES.map((source) => (
            <Card key={source.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" aria-hidden />
                  <h3 className="text-xs font-semibold text-[var(--ex-text)]">{source.name}</h3>
                </div>
                <ToneDot tone={source.tone} />
              </div>
              <div className="mt-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">{source.status}</div>
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{source.coverage}</p>
            </Card>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <GoldButton to="/data-sources">Full source register <ArrowRight className="h-4 w-4" /></GoldButton>
          <GhostButton to="/markets" className="border px-4 py-2.5 text-[var(--ex-text)]">Markets atlas</GhostButton>
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Coverage"
        title="What is actually connected, and what is not."
        sub="This register is deliberately conservative. A capability is not moved to “live” because a screen exists."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COVERAGE.map((item) => (
            <Card key={item.area} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--ex-text)]">{item.area}</h3>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--ex-line)] px-2 py-1 font-mono text-[7px] font-bold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  <ToneDot tone={item.tone} /> {item.status}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ex-text-2)]">{item.body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Non-claims"
        title="What we will not display without evidence."
        sub="A polished interface can make a missing licence look finished. These are the claims we refuse to manufacture."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {NON_CLAIMS.map((item) => (
            <div key={item} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <X className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-down)]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{item}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Corrections"
        title="When the record is wrong, the record changes."
        sub="We do not silently rewrite a public claim. If a material figure or status is corrected, the page shows the date, the change and the reason."
      >
        <div className="space-y-2">
          {CORRECTIONS.slice(0, 5).map((item) => (
            <div key={`${item.date}-${item.title}`} className="rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#d4af37]">{formatCorrectionDate(item.date)}</span>
                <span className="rounded-full border border-[var(--ex-line)] px-2 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.08em] text-[var(--ex-muted)]">{item.type}</span>
                <span className="rounded-full border border-[var(--ex-up)]/30 bg-[var(--ex-up)]/10 px-2 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.08em] text-[var(--ex-up)]">{item.status}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-[var(--ex-text)]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ex-text-2)]">{item.change}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ex-muted)]"><span className="font-semibold text-[var(--ex-text-2)]">Why:</span> {item.reason}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <GhostButton to="/changelog" className="border px-4 py-2.5 text-[var(--ex-text)]">Full public changelog <ArrowRight className="h-3.5 w-3.5" /></GhostButton>
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Go deeper"
        title="Inspect the product and the gaps."
        body="The source register names every feed and fallback. The markets atlas shows the five traded groups without inventing prices. The public changelog records material corrections."
        primaryTo="/data-sources"
        primary="Open the source register"
        secondaryTo="/changelog"
        secondary="Read the public changelog"
      />
    </PublicSiteShell>
  );
}
