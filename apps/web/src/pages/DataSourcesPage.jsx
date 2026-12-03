import React from 'react';
import { AlertTriangle, ArrowRight, Clock3, Database, KeyRound, ShieldCheck } from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import { DATA_SOURCES, SOURCE_RULES } from '@/lib/dataSources';

const TONE = {
  green: 'var(--ex-up)',
  blue: 'var(--ex-info)',
  amber: 'var(--ex-warning)',
  red: 'var(--ex-down)',
};

function StatusPill({ children, tone = 'amber' }) {
  const color = TONE[tone] || TONE.amber;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em]"
      style={{ color, borderColor: `color-mix(in srgb, ${color} 30%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export default function DataSourcesPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Trust · Data sources"
        title={<>What feeds the <span className="tb-gold-text">record.</span></>}
        description="A public register of the market-data, broker-sync, calendar and fund-data sources behind TradingBible. Each entry states its coverage, status, delay and access model — including the fallbacks that are never presented as real prices."
        meta={['Source register', 'Delay shown', 'Fallbacks labelled', 'No fund NAV']}
        actions={(
          <>
            <GoldButton to="/methodology" className="justify-center">Read the methodology <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/markets" className="justify-center">Open the markets atlas</GhostButton>
          </>
        )}
      />

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[var(--ex-text)]">A source is named, not implied.</span>{' '}
          If a page cannot name the source and timestamp behind a value, it cannot present that value as verified. Synthetic data is labelled and is never described as real or executable.
        </PublicNotice>
      </div>

      <PublicSection
        eyebrow="The register"
        title="Every feed has a boundary."
        sub="Status is deliberately conservative. A screen existing is not evidence that a source is live, licensed or complete."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {DATA_SOURCES.map((source) => (
            <Card key={source.id} className="rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]">
                    <Database className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <h2 className="text-base font-semibold text-[var(--ex-text)]">{source.name}</h2>
                </div>
                <StatusPill tone={source.tone}>{source.status}</StatusPill>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ex-text-2)]">{source.coverage}</p>
              <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                  <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><Clock3 className="h-3 w-3" aria-hidden /> Delay / state</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{source.delay}</dd>
                </div>
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                  <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><KeyRound className="h-3 w-3" aria-hidden /> Access</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{source.access}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-[var(--ex-muted)]">{source.note}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Source rules"
        title="Five rules that do not move."
        sub="These rules apply to the terminal, the journal, the public pages and the fund workspace."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {SOURCE_RULES.map((rule) => (
            <div key={rule} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af37]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{rule}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Non-claims"
        title="What this register does not imply."
        sub="A data connection is not a partnership, a licence or a promise of execution."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            'No exchange, broker, venue or data-provider partnership is announced by a connection.',
            'No fund administrator, NAV, auditor or investor record exists behind the fund workspace.',
            'No synthetic series is a real price, a track record or an executable quote.',
            'No card, wallet or payment rail is live because a screen shows a balance or a card design.',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-warning)]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{item}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Go deeper"
        title="Inspect the labels, not just the feed."
        body="The methodology page explains live, delayed, illustrative and proposed data. The markets atlas shows the five traded groups without inventing prices."
        primaryTo="/methodology"
        primary="Read the methodology"
        secondaryTo="/markets"
        secondary="Open the markets atlas"
      />
    </PublicSiteShell>
  );
}
