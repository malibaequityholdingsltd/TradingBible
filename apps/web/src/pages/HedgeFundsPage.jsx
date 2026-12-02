import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, BookOpen, Briefcase, Building2,
  Check, CheckCircle2, Clock3, Code2, Compass, Database, Eye, FileCheck2, Gauge,
  Globe2, GraduationCap, Landmark, Layers, LineChart, Lock, Mail, Map, Minus,
  Network, Plane, Radio, Rocket, Satellite, Scale, ShieldCheck, Ship, Sparkles,
  Target, Terminal, TrendingUp, Users, Wallet, X, Zap,
} from 'lucide-react';
import { Card, GhostButton, GoldButton, Kicker } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import {
  ALT_DATA_GAPS, ANDRA_SECTIONS, ANDRA_SOURCE, CAPABILITY_MATRIX, COMMERCIALS,
  COMPARISON_LEGEND, DAY_IN_THE_LIFE, DESK_SNAPSHOT, DUE_DILIGENCE, FUND_RECORD_STEPS,
  FUND_STACK, HEDGE_FAQ, HERO_STATS, SHARED_GAPS, TRADINGBIBLE_EDGE,
} from '@/lib/hedgeFundProfile';

const ICONS = {
  Activity, AlertTriangle, ArrowRight, BarChart3, BookOpen, Briefcase, Building2,
  Check, CheckCircle2, Clock3, Code2, Compass, Database, Eye, FileCheck2, Gauge,
  Globe2, GraduationCap, Landmark, Layers, LineChart, Lock, Mail, Map, Minus,
  Network, Plane, Radio, Rocket, Satellite, Scale, ShieldCheck, Ship, Sparkles,
  Target, Terminal, TrendingUp, Users, Wallet, X, Zap,
};

const TONE_COLOR = {
  green: 'var(--ex-up)',
  amber: 'var(--ex-warning)',
  red: 'var(--ex-down)',
  blue: 'var(--ex-info)',
  muted: 'var(--ex-muted)',
};

function toneStyle(tone = 'amber') {
  const color = TONE_COLOR[tone] || TONE_COLOR.amber;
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

function IconBox({ name, size = 'md' }) {
  const Icon = ICONS[name] || ShieldCheck;
  const box = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const glyph = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <span className={`grid ${box} shrink-0 place-items-center border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]`}>
      <Icon className={glyph} strokeWidth={1.8} aria-hidden />
    </span>
  );
}

function SectionLink({ href, children }) {
  return (
    <a
      href={href}
      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold text-[#c7c7cc] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7]"
    >
      {children}
    </a>
  );
}

function MatrixValue({ value }) {
  const normalized = String(value || '').toLowerCase();
  const tone = normalized === 'yes'
    ? 'green'
    : normalized === 'partial'
      ? 'amber'
      : normalized === 'pilot' || normalized === 'careers content'
        ? 'blue'
        : normalized === 'no' || normalized === 'not available' || normalized === 'not formed' || normalized === 'not a fund'
          ? 'red'
          : 'muted';
  return <StatusPill tone={tone}>{value}</StatusPill>;
}

function AndraTab({ section, active, onClick }) {
  const Icon = ICONS[section.icon] || Compass;
  return (
    <button
      type="button"
      role="tab"
      id={`andra-tab-${section.id}`}
      aria-selected={active}
      aria-controls={`andra-panel-${section.id}`}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
        active
          ? 'border-[#d4af37]/45 bg-[#d4af37]/10 text-[#f5f5f7]'
          : 'border-white/[0.07] bg-white/[0.02] text-[#8e8e93] hover:border-[#d4af37]/25 hover:text-[#f5f5f7]'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} aria-hidden />
      <span className="truncate">{section.label}</span>
      <span className="ml-auto hidden font-mono text-[7px] uppercase tracking-[0.08em] opacity-70 sm:inline">{section.status}</span>
    </button>
  );
}

export default function HedgeFundsPage() {
  const [activeId, setActiveId] = useState(ANDRA_SECTIONS[0].id);
  const active = ANDRA_SECTIONS.find((section) => section.id === activeId) || ANDRA_SECTIONS[0];

  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="TradingBible for hedge funds"
        title={<>The market record, <span className="tb-gold-text">built for funds.</span></>}
        description="A terminal, journal, risk book and research desk for funds that have to defend every decision. This page maps what Andra Markets publishes, what TradingBible adds, and what neither of us has yet."
        meta={null}
        actions={(
          <>
            <GoldButton to="/hedge-funds/portal">Open the fund portal <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/app/terminal" className="border px-5 py-3 text-[#f5f5f7]">Open the terminal</GhostButton>
            <GhostButton to="/contact" className="border px-5 py-3 text-[#f5f5f7]">Book a walkthrough</GhostButton>
          </>
        )}
      >
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {HERO_STATS.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
              <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">{item.label}</div>
              <div className="mt-1 text-xs font-semibold text-[#f5f5f7]">{item.value}</div>
            </div>
          ))}
        </div>
      </PublicPageHead>

      <section className="mx-auto w-full max-w-[110rem] px-5 pt-6 sm:px-8 sm:pt-8">
        <Card className="mb-4 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <Kicker>Operator portal</Kicker>
            <h2 className="mt-2 text-balance text-xl font-extrabold tracking-[-0.035em] text-[#f5f5f7] sm:text-2xl">
              This page explains the proposition. The portal is the product.
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#8e8e93]">
              Open the full fund workspace: NAV and exposure, positions and risk, investor register, capital calls, research, compliance, documents, reports, operations and settings. It is a clearly marked demo, not a live fund.
            </p>
          </div>
          <GoldButton to="/hedge-funds/portal" className="shrink-0">Open the fund portal <ArrowRight className="h-4 w-4" /></GoldButton>
        </Card>
        <div className="grid gap-4 lg:grid-cols-[1.08fr_.92fr]">
          <Card className="relative overflow-hidden rounded-2xl p-5 sm:p-7">
            <div aria-hidden className="pointer-events-none absolute inset-0 tb-art-halo" style={{ background: 'radial-gradient(ellipse at top right, color-mix(in srgb, var(--tb-gold, #d4af37) 14%, transparent), transparent 55%)' }} />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Kicker>The record</Kicker>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">Illustrative workflow</span>
              </div>
              <h2 className="mt-3 text-balance text-2xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-3xl">One trade. Five surfaces. No orphaned decision.</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8e8e93]">The terminal, broker fill, journal, risk book and review all point at the same record. That is the product a fund can diligence.</p>
              <div className="mt-5 grid gap-2">
                {FUND_RECORD_STEPS.map((step) => (
                  <div key={step.time} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition hover:border-[#d4af37]/25 hover:bg-white/[0.035]">
                    <span className="mt-1 w-10 shrink-0 font-mono text-[9px] font-bold tracking-[0.04em] text-[#d4af37]">{step.time}</span>
                    <IconBox name={step.icon} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#f5f5f7]">{step.title}</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#8e8e93]">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid gap-4">
            <Card className="rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]">Desk snapshot</span>
                <span className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/[0.06] px-2 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.1em] text-[#d4af37]">Illustrative</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {DESK_SNAPSHOT.map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">{item.label}</div>
                    <div className="mt-1 text-sm font-semibold text-[#f5f5f7]">{item.value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                {[
                  ['Record completeness', 'Thesis + fill + review', 'green'],
                  ['Broker account', 'Live account required', 'amber'],
                  ['Fund AUM', 'Not shown', 'muted'],
                ].map(([label, value, tone]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1.5 last:border-0">
                    <span className="text-[10px] text-[#8e8e93]">{label}</span>
                    <span className="text-right text-[10px] font-semibold" style={{ color: TONE_COLOR[tone] }}>{value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-[#6f6b60]">Illustrative workflow only. No live fund performance, positions or AUM are shown.</p>
            </Card>

            <Card className="rounded-2xl p-5">
              <Kicker>Start here</Kicker>
              <h3 className="mt-2 text-lg font-bold tracking-tight text-[#f5f5f7]">See the desk before you map the fund.</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#8e8e93]">Open the guest terminal, then read the fund status. The product and the vehicle are deliberately separate.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <GoldButton to="/app/terminal" className="px-4 py-2.5 text-xs">Open public terminal <ArrowRight className="h-3.5 w-3.5" /></GoldButton>
                <GhostButton to="/pricing" className="border px-4 py-2.5 text-xs text-[#f5f5f7]">Compare plans</GhostButton>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-5 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[#f5f5f7]">This is not a fund offering.</span>{' '}
          TradingBible Capital is proposed. No fund vehicle, outside capital, AUM, audited track record or investor offering exists. Andra Markets is an independent research publisher; the comparison uses only its public pages and is not an endorsement. Read the{' '}
          <Link to="/fund" className="font-semibold text-[#d4af37] hover:underline">fund status</Link>.
        </PublicNotice>
      </div>

      <nav aria-label="On this page" className="mx-auto flex w-full max-w-[110rem] flex-wrap gap-2 px-5 pt-5 sm:px-8">
        {[
          ['Parity map', '#parity'],
          ['Capability matrix', '#matrix'],
          ['The gaps', '#gaps'],
          ['What we bring', '#edge'],
          ['Fund stack', '#stack'],
          ['Due diligence', '#diligence'],
          ['FAQ', '#faq'],
        ].map(([label, href]) => <SectionLink key={href} href={href}>{label}</SectionLink>)}
      </nav>

      <PublicSection
        id="parity"
        eyebrow="Parity map"
        title="Everything Andra publishes, translated."
        sub="Six public sections. Each one is mapped to what exists inside TradingBible today and what remains a gap. Nothing is copied into the product just to fill a card."
      >
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6" role="tablist" aria-label="Andra Markets sections">
          {ANDRA_SECTIONS.map((section) => (
            <AndraTab
              key={section.id}
              section={section}
              active={section.id === active.id}
              onClick={() => setActiveId(section.id)}
            />
          ))}
        </div>

        <div
          id={`andra-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`andra-tab-${active.id}`}
          className="mt-4 grid gap-3 lg:grid-cols-[1.05fr_.95fr]"
        >
          <Card className="rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Kicker>Andra publishes</Kicker>
                <h3 className="mt-2 text-lg font-bold tracking-tight text-[#f5f5f7]">{active.andraTitle}</h3>
              </div>
              <StatusPill tone={active.tone}>{active.status}</StatusPill>
            </div>
            <ul className="mt-4 space-y-2">
              {active.andra.map((item) => (
                <li key={item} className="flex gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 text-xs leading-relaxed text-[#c7c7cc]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ex-info)' }} />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[10px] leading-relaxed text-[#6f6b60]">
              Source: <a href={ANDRA_SOURCE.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-[#d4af37] hover:underline">{ANDRA_SOURCE.name}</a> public site, reviewed {ANDRA_SOURCE.reviewed}. {ANDRA_SOURCE.note}
            </p>
          </Card>

          <div className="grid gap-3">
            <Card className="rounded-2xl p-5">
              <Kicker>TradingBible today</Kicker>
              <h3 className="mt-2 text-lg font-bold tracking-tight text-[#f5f5f7]">{active.tbTitle}</h3>
              <ul className="mt-4 space-y-2">
                {active.tb.map((item) => (
                  <li key={item} className="flex gap-2 rounded-lg border border-[#d4af37]/10 bg-[#d4af37]/[0.04] px-3 py-2 text-xs leading-relaxed text-[#c7c7cc]">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
                    {item}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="rounded-2xl border-dashed p-5">
              <div className="flex items-center justify-between gap-2">
                <Kicker>Gap</Kicker>
                <StatusPill tone={active.tone}>{active.status === 'Covered' ? 'No critical gap' : 'Open'}</StatusPill>
              </div>
              <ul className="mt-3 space-y-1.5">
                {active.gap.map((item) => (
                  <li key={item} className="flex gap-2 text-xs leading-relaxed text-[#8e8e93]">
                    <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8e8e93]" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-[#c7c7cc]">{active.verdict}</p>
            </Card>
          </div>
        </div>
      </PublicSection>

      <PublicSection
        id="matrix"
        eyebrow="Capability matrix"
        title="What each public site shows."
        sub="A yes means the capability is visible on the public site. “Not shown publicly” is not a claim that a private product lacks it. We only compare what can be seen."
      >
        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.02]">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08]">
                <th className="px-4 py-3 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Capability</th>
                <th className="px-4 py-3 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Andra public site</th>
                <th className="px-4 py-3 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">TradingBible</th>
                <th className="px-4 py-3 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Note</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITY_MATRIX.map((row) => (
                <tr key={row.capability} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold text-[#f5f5f7]">{row.capability}</td>
                  <td className="px-4 py-3"><MatrixValue value={row.andra} /></td>
                  <td className="px-4 py-3"><MatrixValue value={row.tb} /></td>
                  <td className="max-w-md px-4 py-3 leading-relaxed text-[#8e8e93]">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {COMPARISON_LEGEND.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.02] px-2.5 py-1 text-[9px] font-semibold text-[#8e8e93]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: TONE_COLOR[item.tone] }} />
              {item.label}
            </span>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        id="gaps"
        eyebrow="The honest gap list"
        title="What Andra has that we do not."
        sub="Eight alternative-data families are visible on Andra’s public site. TradingBible has none of them live. Each would need a licensed feed, a methodology and a provenance record before it could be called a product."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ALT_DATA_GAPS.map((gap) => (
            <Card key={gap.id} hover className="rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <IconBox name={gap.icon} />
                <StatusPill tone="red">Gap</StatusPill>
              </div>
              <h3 className="mt-3 text-base font-bold tracking-tight text-[#f5f5f7]">{gap.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]"><span className="font-semibold text-[#c7c7cc]">Andra publishes:</span> {gap.andra}.</p>
              <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <div className="font-mono text-[7px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">TradingBible</div>
                <div className="mt-0.5 text-xs font-semibold" style={{ color: 'var(--ex-down)' }}>{gap.tb}</div>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-[#6f6b60]">{gap.note}</p>
            </Card>
          ))}
        </div>
        <div className="mt-4">
          <PublicNotice>
            <span className="font-semibold text-[#f5f5f7]">No borrowed numbers.</span>{' '}
            The figures on Andra’s site belong to Andra. This page does not reproduce them as TradingBible data. A future feed would be labelled with its source, timestamp and methodology before it appeared in the terminal.
          </PublicNotice>
        </div>
      </PublicSection>

      <PublicSection
        id="edge"
        eyebrow="What we bring"
        title="A desk Andra’s public site does not show."
        sub="These are TradingBible products, not claims about Andra’s private business. The comparison is deliberately limited to what each public site makes visible."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRADINGBIBLE_EDGE.map((item) => (
            <Card key={item.title} hover className="rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <IconBox name={item.icon} />
                <StatusPill tone={item.status === 'Available' ? 'green' : 'blue'}>{item.status}</StatusPill>
              </div>
              <h3 className="mt-3 text-base font-bold tracking-tight text-[#f5f5f7]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{item.body}</p>
            </Card>
          ))}
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {[
            [Terminal, 'See the desk', 'Open the guest terminal and inspect the chart, order flow and journal surfaces.', '/app/terminal'],
            [BookOpen, 'Read the product map', 'Every public feature page, from broker integrations to performance analytics.', '/features'],
            [FileCheck2, 'Read the fund status', 'The legal, operational and disclosure gates that remain open before a fund can exist.', '/fund'],
          ].map(([Icon, title, body, to]) => (
            <Link key={title} to={to} className="group flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-[#d4af37]/30 hover:bg-white/[0.035]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#d4af37]/20 bg-[#d4af37]/[0.06] text-[#d4af37]"><Icon className="h-4 w-4" /></span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-semibold text-[#f5f5f7]">{title} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
                <span className="mt-1 block text-xs leading-relaxed text-[#8e8e93]">{body}</span>
              </span>
            </Link>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        id="neither"
        eyebrow="What neither has"
        title="A comparison table cannot manufacture a fund."
        sub="Andra is a research publisher, not a hedge fund. TradingBible Capital is proposed, not formed. These are the gates that no amount of interface work can close."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SHARED_GAPS.map((gap) => (
            <Card key={gap.title} className="rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <IconBox name={gap.icon} />
                <StatusPill tone="muted">Not present</StatusPill>
              </div>
              <h3 className="mt-3 text-sm font-bold tracking-tight text-[#f5f5f7]">{gap.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{gap.body}</p>
            </Card>
          ))}
        </div>
        <div className="mt-4">
          <PublicNotice>
            <span className="font-semibold text-[#f5f5f7]">The fund is not a theme.</span>{' '}
            A real vehicle needs a separate entity, counsel, registration or exemption, approved documents, independent administration, audit, custody, prime brokerage, AML/KYC, insurance, seed capital and regulatory review. The{' '}
            <Link to="/fund" className="font-semibold text-[#d4af37] hover:underline">fund status page</Link>{' '}
            lists them without dressing them up.
          </PublicNotice>
        </div>
      </PublicSection>

      <PublicSection
        id="stack"
        eyebrow="Fund stack"
        title="What is live, what is pilot, what needs a partner."
        sub="A fund does not become real because a dashboard exists. The software stack is one layer; the legal, custody and administration stack is another."
      >
        <div className="grid items-start gap-3 lg:grid-cols-3">
          {[
            ['Live today', FUND_STACK.live, 'green', 'Available inside the platform'],
            ['Pilot or design', FUND_STACK.pilot, 'blue', 'Scoped, not an open product'],
            ['Partner or not formed', FUND_STACK.partner, 'red', 'Requires an external, regulated provider'],
          ].map(([title, items, tone, note]) => (
            <Card key={title} className="rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold tracking-tight text-[#f5f5f7]">{title}</h3>
                <StatusPill tone={tone}>{items.length}</StatusPill>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-[#6f6b60]">{note}</p>
              <div className="mt-4 space-y-2">
                {items.map((item) => (
                  <div key={item.title} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: TONE_COLOR[tone] }} />
                      <span className="text-xs font-semibold text-[#f5f5f7]">{item.title}</span>
                    </div>
                    <p className="mt-1 text-[10px] leading-relaxed text-[#8e8e93]">{item.body}</p>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        id="day"
        eyebrow="A day on the desk"
        title="The record, from pre-trade to review."
        sub="A workflow, not a performance claim. Every step is about keeping the decision and its evidence together."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {DAY_IN_THE_LIFE.map((step, index) => (
            <Card key={step.title} className="relative rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-bold tracking-[0.12em] text-[#d4af37]">0{index + 1}</span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[#8e8e93]">{step.time}</span>
              </div>
              <div className="mt-3"><IconBox name={step.icon} size="sm" /></div>
              <h3 className="mt-3 text-sm font-bold tracking-tight text-[#f5f5f7]">{step.title}</h3>
              <p className="mt-1 text-[10px] leading-relaxed text-[#8e8e93]">{step.body}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        id="diligence"
        eyebrow="Due diligence"
        title="The questions a fund should ask before it trusts a desk."
        sub="A short, practical list. Some answers are available today; some require a partner, a policy or a legal opinion."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {DUE_DILIGENCE.map((item) => (
            <Card key={item.title} className="rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <IconBox name={item.status === 'Not confirmed' ? 'AlertTriangle' : 'CheckCircle2'} size="sm" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold tracking-tight text-[#f5f5f7]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#8e8e93]">{item.body}</p>
                  </div>
                </div>
                <StatusPill tone={item.status === 'Evidence available' ? 'green' : item.status === 'Not confirmed' || item.status === 'Partner required' ? 'red' : 'blue'}>{item.status}</StatusPill>
              </div>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        id="engage"
        eyebrow="Engage"
        title="Start with the desk. Scope the fund stack separately."
        sub="No institutional price is published because the scope changes with data, deployment and support. The individual plan is public."
      >
        <div className="grid gap-3 lg:grid-cols-3">
          {COMMERCIALS.map((plan) => (
            <Card key={plan.name} hover className={`relative flex flex-col rounded-2xl p-5 ${plan.tone === 'featured' ? 'border-[#d4af37]/40' : ''}`}>
              {plan.tone === 'featured' && <div className="absolute right-4 top-4 rounded-full border border-[#d4af37]/25 bg-[#d4af37]/10 px-2.5 py-1 font-mono text-[7px] font-bold uppercase tracking-[0.12em] text-[#d4af37]">Most relevant</div>}
              <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">{plan.name}</div>
              <div className="mt-3 flex items-end gap-1">
                <span className="font-mono text-3xl font-bold tracking-tight text-[#f5f5f7]">{plan.price}</span>
                {plan.period && <span className="mb-1 text-xs text-[#8e8e93]">{plan.period}</span>}
              </div>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#8e8e93]">{plan.body}</p>
              <div className="mt-4">
                {plan.tone === 'featured' ? (
                  <GoldButton to={plan.to} className="w-full justify-center px-4 py-2.5 text-xs">{plan.cta} <ArrowRight className="h-3.5 w-3.5" /></GoldButton>
                ) : (
                  <GhostButton to={plan.to} className="w-full justify-center border px-4 py-2.5 text-xs text-[#f5f5f7]">{plan.cta} <ArrowRight className="h-3.5 w-3.5" /></GhostButton>
                )}
              </div>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-[#6f6b60]">Institutional work is scoped after a discovery call. No fund interest, managed account or investment product is sold on this page.</p>
      </PublicSection>

      <PublicSection
        id="faq"
        eyebrow="FAQ"
        title="Straight answers."
        sub="The comparison is only useful if the boundaries are as clear as the capabilities."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {HEDGE_FAQ.map((item) => (
            <Card key={item.q} className="rounded-2xl p-5">
              <h3 className="text-sm font-bold tracking-tight text-[#f5f5f7]">{item.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#8e8e93]">{item.a}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Fund walkthrough"
        title={<>Map the desk to your fund. <span className="tb-gold-text">Keep the gaps visible.</span></>}
        body="Bring a workflow, a data question and a diligence list. We will show what the platform does today, what needs a partner and what is not built."
        primary="Request a walkthrough"
        primaryHref="mailto:support@tradingbible.app?subject=Hedge%20fund%20walkthrough"
        secondary="Read the fund status"
        secondaryTo="/fund"
      />
    </PublicSiteShell>
  );
}
