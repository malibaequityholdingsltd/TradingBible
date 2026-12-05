import React from 'react';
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
  COMMERCIALS, DAY_IN_THE_LIFE, DESK_SNAPSHOT, DUE_DILIGENCE, FUND_RECORD_STEPS,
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

export default function HedgeFundsPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="TradingBible for hedge funds"
        title={<>The market record, <span className="tb-gold-text">built for funds.</span></>}
        description="A terminal, journal, risk book and research desk for funds that have to defend every decision. The platform is live. TradingBible Capital is proposed, with no fund vehicle, AUM, track record or investor offering."
        meta={null}
        actions={(
          <>
            <GoldButton to="/hedge-funds/portal">Open the fund workspace <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/app/terminal" className="border px-5 py-3 text-[#f5f5f7]">Open the terminal</GhostButton>
            <GhostButton to="/contact" className="border px-5 py-3 text-[#f5f5f7]">Request a walkthrough</GhostButton>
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
            <Kicker>Operator workspace</Kicker>
            <h2 className="mt-2 text-balance text-xl font-extrabold tracking-[-0.035em] text-[#f5f5f7] sm:text-2xl">
              This page explains the proposition. The workspace tracks the build.
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#8e8e93]">
              The portal is a restricted pre-launch fund-construction workspace, not a live fund. It records the legal, regulatory, fiduciary and operating work that remains: vehicle, offering, providers, controls, capital, reporting and evidence. Access is limited to admins, hired staff and accounts explicitly approved by the operator. Every section shows a verified fact or a real gap. There are no illustrative NAVs, positions, investors or performance figures.
            </p>
          </div>
          <GoldButton to="/hedge-funds/portal" className="shrink-0">Open the fund workspace <ArrowRight className="h-4 w-4" /></GoldButton>
        </Card>
        <div className="grid gap-4 lg:grid-cols-[1.08fr_.92fr]">
          <Card className="relative overflow-hidden rounded-2xl p-5 sm:p-7">
            <div aria-hidden className="pointer-events-none absolute inset-0 tb-art-halo" style={{ background: 'radial-gradient(ellipse at top right, color-mix(in srgb, var(--tb-gold, #d4af37) 14%, transparent), transparent 55%)' }} />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Kicker>The record</Kicker>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">Example workflow</span>
              </div>
              <h2 className="mt-3 text-balance text-2xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-3xl">One trade. Five surfaces. No orphaned decision.</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#8e8e93]">An example operating loop, not a live log. The terminal, broker fill, journal, risk book and review all point at the same record. That is the product a fund can diligence.</p>
              <div className="mt-5 grid gap-2">
                {FUND_RECORD_STEPS.map((step) => (
                  <div key={step.step} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition hover:border-[#d4af37]/25 hover:bg-white/[0.035]">
                    <span className="mt-1 w-10 shrink-0 font-mono text-[9px] font-bold tracking-[0.04em] text-[#d4af37]">{step.step}</span>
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
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]">Platform status</span>
                <span className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/[0.06] px-2 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.1em] text-[#d4af37]">Public status</span>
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
                  ['Broker sync', 'Read-only live accounts', 'green'],
                  ['Fund AUM', 'Not applicable', 'muted'],
                  ['Track record', 'None', 'muted'],
                ].map(([label, value, tone]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-1.5 last:border-0">
                    <span className="text-[10px] text-[#8e8e93]">{label}</span>
                    <span className="text-right text-[10px] font-semibold" style={{ color: TONE_COLOR[tone] }}>{value}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-[#6f6b60]">Platform facts, not fund performance. No NAV, AUM or audited return series is shown because none exists.</p>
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
          TradingBible Capital is proposed. No fund vehicle, outside capital, AUM, audited track record or investor offering exists. Read the{' '}
          <Link to="/fund" className="font-semibold text-[#d4af37] hover:underline">fund status</Link>.
        </PublicNotice>
      </div>

      <nav aria-label="On this page" className="mx-auto flex w-full max-w-[110rem] flex-wrap gap-2 px-5 pt-5 sm:px-8">
        {[
          ['Platform today', '#platform'],
          ['What the fund needs', '#gaps'],
          ['Fund stack', '#stack'],
          ['Due diligence', '#diligence'],
          ['FAQ', '#faq'],
        ].map(([label, href]) => <SectionLink key={href} href={href}>{label}</SectionLink>)}
      </nav>

      <PublicSection
        id="platform"
        eyebrow="Platform today"
        title="The desk is live. The fund is not."
        sub="These are TradingBible products available today. They are software, not a fund vehicle, an investment offering or a performance claim."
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
        <div className="mt-4">
          <PublicNotice>
            <span className="font-semibold text-[#f5f5f7]">Broker connections are read-only by default.</span>{' '}
            The live adapters are Binance, Bybit and OKX. The platform reads balances, positions and fills. It does not place orders or modify the account. Other providers show “Adapter not live yet” and cannot connect. Revoke access from the provider at any time.
          </PublicNotice>
        </div>
      </PublicSection>

      <PublicSection
        id="gaps"
        eyebrow="The honest gap list"
        title="What the fund still needs."
        sub="A dashboard cannot manufacture a fund. These are the legal, regulatory, custody, administration and evidence gaps that remain open."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SHARED_GAPS.map((gap) => (
            <Card key={gap.title} className="rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <IconBox name={gap.icon} />
                <StatusPill tone="red">Open</StatusPill>
              </div>
              <h3 className="mt-3 text-sm font-bold tracking-tight text-[#f5f5f7]">{gap.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8e8e93]">{gap.body}</p>
            </Card>
          ))}
        </div>
        <div className="mt-4">
          <PublicNotice>
            <span className="font-semibold text-[#f5f5f7]">No borrowed numbers.</span>{' '}
            This page does not publish AUM, NAV, returns or a track record. A backtest is not a track record, and a software workflow is not a fund.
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
        sub="The product and the fund are separate. The boundaries should be as clear as the capabilities."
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
