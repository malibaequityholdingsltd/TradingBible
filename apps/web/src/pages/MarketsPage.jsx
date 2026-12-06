import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, BarChart3, Bitcoin, Briefcase, CalendarDays, Code2, Coins,
  Database, DollarSign, Gauge, Globe2, Grid2x2, Layers, Layers3, LineChart, LockKeyhole, Newspaper,
  Server, ShieldCheck, Wallet,
} from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import { ATLAS_NON_CLAIMS, MARKET_GROUPS, REFERENCE_COVERAGE } from '@/lib/marketsAtlas';

const ICONS = { Activity, BarChart3, Bitcoin, Coins, DollarSign, Layers, Wallet };

const MARKETLAB_TOOLS = [
  { to: '/markets/screener', label: 'Screener', body: 'Stocks, ETFs, crypto, CEX, DEX and bond ETFs.', icon: Gauge, access: 'member' },
  { to: '/markets/heatmaps', label: 'Heatmaps', body: 'Cross-asset weighted map by period and sector.', icon: Grid2x2, access: 'member' },
  { to: '/markets/calendars', label: 'Calendars', body: 'Economic releases, earnings, dividends and IPOs.', icon: CalendarDays, access: 'member' },
  { to: '/markets/news', label: 'News flow', body: 'Source-labelled headlines across six market groups.', icon: Newspaper, access: 'member' },
  { to: '/markets/portfolios', label: 'Portfolios', body: 'A browser-local ledger with average cost and P&L.', icon: Briefcase, access: 'member' },
  { to: '/markets/yield-curves', label: 'Yield curves', body: 'US Treasury curve, history and 2s10s / 3m10y.', icon: LineChart, access: 'member' },
  { to: '/markets/options', label: 'Options', body: 'Delayed chain, IV, Greeks and a payoff lab.', icon: Layers3, access: 'member' },
  { to: '/markets/macro', label: 'Macro map', body: 'World Bank growth, inflation, debt and population.', icon: Globe2, access: 'member' },
  { to: '/pine', label: 'Pine Lab', body: 'Run a safe Pine-like subset on real OHLC candles.', icon: Code2, access: 'member' },
  { to: '/mcp', label: 'MCP server', body: 'Read-only market tools for MCP-capable agents.', icon: Server, access: 'member' },
  { to: '/data-sources', label: 'Data sources', body: 'Live status, delay and licensing for every feed.', icon: Database, access: 'public' },
];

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

function GroupCard({ group }) {
  const Icon = ICONS[group.icon] || Activity;
  return (
    <Card className="flex flex-col rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]">
          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <StatusPill tone={group.tone}>{group.status}</StatusPill>
      </div>
      <h2 className="mt-3 text-lg font-bold tracking-tight text-[var(--ex-text)]">{group.label}</h2>
      <dl className="mt-3 space-y-2 text-xs leading-relaxed">
        <div>
          <dt className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[var(--ex-muted)]">Session</dt>
          <dd className="mt-0.5 text-[var(--ex-text-2)]">{group.session}</dd>
        </div>
        <div>
          <dt className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[var(--ex-muted)]">Reference venues</dt>
          <dd className="mt-0.5 text-[var(--ex-text-2)]">{group.venues}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {group.examples.map((symbol) => (
          <span key={symbol} className="rounded-md border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2 py-1 font-mono text-[9px] font-bold text-[var(--ex-text-2)]">{symbol}</span>
        ))}
      </div>
      <p className="mt-3 flex-1 text-[11px] leading-relaxed text-[var(--ex-muted)]">{group.note}</p>
      <GhostButton to={`/app/terminal?symbol=${encodeURIComponent(group.terminalSymbol)}`} className="mt-4 w-full justify-center border px-4 py-2.5 text-xs text-[var(--ex-text)]">
        Open {group.terminalSymbol} in the terminal <ArrowRight className="h-3.5 w-3.5" />
      </GhostButton>
    </Card>
  );
}

export default function MarketsPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Markets · Reference atlas"
        title={<>Five traded markets. <span className="tb-gold-text">One record.</span></>}
        description="This atlas records the market groups, session windows, reference venues and example instruments behind the terminal. It does not display prices. A quote belongs in the terminal, beside its source, timestamp and feed state."
        meta={['5 traded groups', 'Digital assets separate', 'No prices on this page', 'Feed state shown']}
        actions={(
          <>
            <GoldButton to="/app/terminal" className="justify-center">Open the public terminal <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/features/market-data" className="justify-center">How market data works</GhostButton>
          </>
        )}
      />

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[var(--ex-text)]">Reference information, not a quote board.</span>{' '}
          No price, execution, venue partnership or live-market claim is made on this page. The terminal shows a value only when a real feed supplies it, with source and timestamp.
        </PublicNotice>
      </div>

      <PublicSection
        eyebrow="The five groups"
        title="The boundary around what the desk covers."
        sub="A market group is a product boundary, not a claim that every instrument is available on every plan, from every feed or in every jurisdiction."
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {MARKET_GROUPS.map((group) => <GroupCard key={group.id} group={group} />)}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Beyond the five"
        title="Balances and reference coverage are separate."
        sub="Digital-asset balances and listed equities appear in the product, but they are not a sixth order book or a promise of execution."
      >
        <div className="grid gap-3 md:grid-cols-2">
          {REFERENCE_COVERAGE.map((item) => {
            const Icon = ICONS[item.icon] || Layers;
            return (
              <Card key={item.id} className="rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]">
                    <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <StatusPill tone={item.tone}>{item.status}</StatusPill>
                </div>
                <h3 className="mt-3 text-base font-semibold text-[var(--ex-text)]">{item.label}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ex-text-2)]">{item.body}</p>
              </Card>
            );
          })}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="MarketLab · members"
        title="Ten member surfaces, each with its source on the page."
        sub="The atlas is public. The MarketLab workstation is not: screener, heatmaps, calendars, news flow, portfolios, yield curves, options, macro maps, Pine Lab and the MCP server require a signed-in account and open inside the member app shell. The data-sources register stays public."
      >
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {MARKETLAB_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link key={tool.to} to={tool.to} className="group flex items-start gap-3 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4 transition hover:border-[#d4af37]/35 hover:bg-[var(--ex-panel-2)]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]">
                  <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ex-text)]">
                    {tool.label}
                    {tool.access === 'member' && <LockKeyhole className="h-3 w-3 text-[var(--ex-muted)]" aria-label="Sign-in required" />}
                    <ArrowRight className="ml-auto h-3 w-3 text-[var(--ex-muted)] transition group-hover:translate-x-0.5 group-hover:text-[#d4af37]" />
                  </span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-[var(--ex-muted)]">{tool.body}</span>
                  <span className="mt-1.5 block font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">
                    {tool.access === 'member' ? 'Member tool · sign in required' : 'Public reference'}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Non-claims"
        title="What this atlas does not do."
        sub="A reference page is useful only if it is clear about the line between coverage and a live market."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {ATLAS_NON_CLAIMS.map((item) => (
            <div key={item} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af37]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{item}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Go to the working surface"
        title="The terminal is where the feed lives."
        body="Open the public terminal to inspect charts, order flow and market context. No account is required for the guest view; member areas require a live subscription."
        primaryTo="/app/terminal"
        primary="Open the public terminal"
        secondaryTo="/methodology"
        secondary="Read the data standards"
      />
    </PublicSiteShell>
  );
}
