import React, { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowUpRight, BarChart3, BookOpen, Building2,
  CalendarClock, Check, CheckCircle2, CircleDollarSign, ClipboardCheck, Clock3,
  Download, ExternalLink, FileCheck2, FileText, Gauge, Layers, ListChecks,
  LockKeyhole, Mail, Pencil, Plus, RefreshCw, Scale, ShieldCheck, Sparkles,
  Target, TrendingDown, TrendingUp, Upload, UserPlus, Users, Wallet, X,
} from 'lucide-react';
import {
  AtAlert, AtBadge, AtButton, AtMetric, AtSparkline, AtTabs,
} from '@/components/AtelierUI';
import {
  ACTIVITY, ALLOCATION, DEMO, DISTRIBUTIONS, FEE_LINES, FUND_PROFILE, INCIDENTS,
  INTEGRATIONS, MACRO_INDICATORS, NAV_SERIES, OPERATING_RHYTHM, PIPELINE,
  POSITIONS, RECONCILIATIONS, RESTRICTED_LIST, RISK_LIMITS, ROLE_MATRIX,
  SERVICE_PROVIDERS, STRESS_TESTS, TRADE_IDEAS, TRADES, UPCOMING, VAR_SERIES,
} from '@/lib/fundPortalData';
import {
  AllocationDonut, DEFAULT_SETTINGS, EmptyRow, LimitList, Meter, NavChart,
  PageHead, Panel, SECTIONS, SearchInput, StatusChip, downloadCsv, downloadJson,
  fmtK, fmtM, fmtNum, fmtPct, fmtQty, initials, toneClass,
} from './FundPortalUI';

function Kpi({ icon, label, value, note, tone }) {
  return <AtMetric icon={icon} label={label} value={value} note={note} tone={tone} />;
}

function SectionIntro({ eyebrow, title, sub, actions }) {
  return <PageHead eyebrow={eyebrow} title={title} sub={sub} actions={actions} />;
}

function exportRows(filename, headers, rows) {
  downloadCsv(filename, headers, rows);
}

/* ── Overview ─────────────────────────────────────────────────────── */

export function OverviewSection({ onNavigate, onOpenModal, onRunStress, stressRun, notify }) {
  const [range, setRange] = useState('YTD');
  const [rhythm, setRhythm] = useState('Daily');

  const exportSnapshot = () => {
    downloadJson('tbc-fund-portal-snapshot-demo.json', {
      generatedAt: new Date().toISOString(),
      note: 'Illustrative demo workspace. TradingBible Capital is proposed and has no fund vehicle, outside capital, AUM, audited track record or investor offering.',
      fund: FUND_PROFILE,
      demoMetrics: DEMO,
      allocation: ALLOCATION,
      positions: POSITIONS,
    });
    notify('Demo snapshot exported as JSON.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Fund command"
        title="The fund, at a glance."
        sub="One operating view of NAV, exposure, risk, investors and the work that keeps the fund clean. Every number in this workspace is illustrative."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportSnapshot}>Export snapshot</AtButton>
            <AtButton variant="gold" icon={Plus} onClick={() => onOpenModal('investor')}>Add investor</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Wallet} label="Illustrative AUM" value={fmtM(DEMO.aum)} note="Demo data · not live" />
        <Kpi icon={TrendingUp} label="MTD" value={fmtPct(DEMO.mtd)} note="Nov 2026 · demo" tone="text-[var(--at-green)]" />
        <Kpi icon={BarChart3} label="YTD" value={fmtPct(DEMO.ytd)} note="Demo track record" tone="text-[var(--at-green)]" />
        <Kpi icon={Gauge} label="Volatility" value={`${DEMO.vol.toFixed(1)}%`} note="Annualised · demo" />
        <Kpi icon={Target} label="Sharpe" value={DEMO.sharpe.toFixed(2)} note="Demo calculation" />
        <Kpi icon={TrendingDown} label="Max drawdown" value={fmtPct(DEMO.maxDrawdown)} note="Demo calculation" tone="text-[var(--at-red)]" />
      </div>

      <div className="fp-grid-2">
        <Panel
          title="Demo NAV"
          sub="A proposed fund has no audited NAV. This series exists to exercise the reporting workflow."
          action={<StatusChip>Illustrative</StatusChip>}
        >
          <NavChart series={NAV_SERIES} range={range} onRangeChange={setRange} />
        </Panel>
        <Panel title="Allocation" sub="Look-through NAV mix at the demo snapshot.">
          <AllocationDonut items={ALLOCATION} centerValue="100%" centerLabel="NAV mix" />
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel
          title="Risk limits"
          sub="Live-style limit monitoring on the demo book. Amber is a watch, red is a breach."
          action={<AtButton size="sm" variant="quiet" icon={ArrowUpRight} onClick={() => onNavigate('risk')}>Open risk</AtButton>}
        >
          <LimitList items={RISK_LIMITS} max={5} />
        </Panel>
        <Panel title="Upcoming obligations" sub="The next items on the fund calendar.">
          <div className="fp-list">
            {UPCOMING.map((item) => (
              <div key={item.id} className="fp-list-row">
                <span className="fp-list-icon"><CalendarClock className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{item.title}</div>
                  <div className="fp-list-sub">{item.owner}</div>
                </div>
                <div className="fp-list-meta">
                  {item.date}
                  <div className="mt-1"><StatusChip tone={item.tone}>{item.tone === 'amber' ? 'Due soon' : item.tone === 'green' ? 'Scheduled' : 'Watch'}</StatusChip></div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Today’s activity" sub="A demo audit trail from the operating desk." action={<StatusChip>Live-style</StatusChip>}>
          <div className="fp-timeline">
            {ACTIVITY.map((item) => (
              <div key={item.id} className="fp-timeline-row">
                <span className="fp-timeline-time">{item.time}</span>
                <div className="fp-timeline-copy">
                  <strong>{item.actor} · {item.action}</strong>
                  <span>{item.detail}</span>
                </div>
                <span className="fp-timeline-actor">{item.tone}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="Operating rhythm"
          sub="What a fund actually does, not just what it displays."
          action={<AtButton size="sm" variant="quiet" icon={RefreshCw} onClick={() => onRunStress()}>Run check</AtButton>}
        >
          <AtTabs
            tabs={Object.keys(OPERATING_RHYTHM).map((id) => ({ id, label: id }))}
            active={rhythm}
            onChange={setRhythm}
          />
          <div className="mt-3 grid gap-2">
            {OPERATING_RHYTHM[rhythm].map((item) => (
              <div key={item} className="flex items-start gap-2 text-[10px] leading-relaxed text-[var(--at-ink-2)]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--at-gold)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 border-t border-[var(--at-line-soft)] pt-2 text-[8.5px] leading-relaxed text-[var(--at-mut)]">
            Last demo check: {stressRun}. These are operating prompts, not regulatory advice.
          </p>
        </Panel>
      </div>

      <Panel
        title="Portal coverage"
        sub="Every module a hedge-fund operator expects, in one workspace. Open any surface to inspect the workflow."
        className="mt-3"
      >
        <div className="fp-coverage-grid">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                type="button"
                className="fp-coverage-card text-left"
                onClick={() => onNavigate(section.id)}
              >
                <span className="fp-coverage-icon"><Icon className="h-3.5 w-3.5" /></span>
                <strong>{section.label}</strong>
                <span>{section.desc}</span>
              </button>
            );
          })}
        </div>
      </Panel>
    </>
  );
}

/* ── Portfolio ────────────────────────────────────────────────────── */

export function PortfolioSection({ positions, onOpenModal, notify }) {
  const [query, setQuery] = useState('');
  const [asset, setAsset] = useState('All');
  const [side, setSide] = useState('All');

  const assetClasses = ['All', ...Array.from(new Set(positions.map((position) => position.assetClass)))];
  const filtered = positions.filter((position) => {
    const haystack = `${position.symbol} ${position.name} ${position.assetClass} ${position.region}`.toLowerCase();
    return (!query || haystack.includes(query.toLowerCase()))
      && (asset === 'All' || position.assetClass === asset)
      && (side === 'All' || position.side === side);
  });

  const grouped = Array.from(positions.reduce((map, position) => {
    const current = map.get(position.assetClass) || 0;
    map.set(position.assetClass, current + position.weight);
    return map;
  }, new Map())).map(([label, value]) => ({ label, value }));

  const exportPositions = () => {
    exportRows(
      'tbc-demo-positions.csv',
      ['Symbol', 'Name', 'Asset class', 'Side', 'Quantity', 'Entry', 'Last', 'P&L', 'Weight %', 'Liquidity days', 'Region'],
      positions.map((position) => [position.symbol, position.name, position.assetClass, position.side, position.quantity, position.entry, position.last, position.pnl, position.weight, position.liquidity, position.region]),
    );
    notify('Demo positions exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Portfolio"
        title="The book, position by position."
        sub="Positions, exposure, liquidity and the trade blotter. The data is illustrative; the controls mirror the workflows a fund needs."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportPositions}>Export positions</AtButton>
            <AtButton variant="gold" icon={Plus} onClick={() => onOpenModal('position')}>Add position</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Layers} label="Gross exposure" value={`${DEMO.grossExposure}%`} note="Demo limit 180%" />
        <Kpi icon={Scale} label="Net exposure" value={`${DEMO.netExposure}%`} note="Demo limit 60%" />
        <Kpi icon={Layers} label="Positions" value={positions.length} note="Across 6 asset classes" />
        <Kpi icon={Wallet} label="Cash & T-bills" value={`${DEMO.cash}%`} note="Demo cash buffer" />
        <Kpi icon={Clock3} label="Liquidity" value={`${DEMO.liquidityDays} days`} note="90% of the book" />
        <Kpi icon={Target} label="Top position" value="18.4%" note="ES · inside 20% limit" tone="text-[var(--at-amber)]" />
      </div>

      <Panel
        title="Positions"
        sub="Filter the demo book by asset class and direction."
        flush
        action={<StatusChip>Illustrative book</StatusChip>}
      >
        <div className="fp-card-pad" style={{ paddingBottom: 0 }}>
          <div className="fp-filterbar">
            <SearchInput value={query} onChange={setQuery} placeholder="Search symbol or name" />
            <select className="at-select" value={asset} onChange={(event) => setAsset(event.target.value)} aria-label="Filter by asset class">
              {assetClasses.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select className="at-select" value={side} onChange={(event) => setSide(event.target.value)} aria-label="Filter by direction">
              {['All', 'Long', 'Short'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{filtered.length} rows</span>
          </div>
        </div>
        <div className="fp-table-wrap" style={{ borderInline: 0, borderBottom: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead>
              <tr>
                <th>Instrument</th>
                <th>Asset class</th>
                <th>Side</th>
                <th>Qty</th>
                <th>Entry</th>
                <th>Last</th>
                <th>P&amp;L</th>
                <th>Weight</th>
                <th>Liquidity</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={9} />}
              {filtered.map((position) => (
                <tr key={position.id}>
                  <td>
                    <span className="is-strong">{position.symbol}</span>
                    <span className="ml-1.5 text-[var(--at-mut)]">{position.name}</span>
                  </td>
                  <td>{position.assetClass}</td>
                  <td className={position.side === 'Long' ? 'is-up' : 'is-down'}>{position.side}</td>
                  <td className="is-num">{fmtQty(position.quantity)}</td>
                  <td className="is-num">{fmtNum(position.entry, position.entry < 10 ? 4 : 2)}</td>
                  <td className="is-num">{fmtNum(position.last, position.last < 10 ? 4 : 2)}</td>
                  <td className={`is-num ${toneClass(position.pnl)}`}>{fmtK(position.pnl)}</td>
                  <td className="is-num">{position.weight.toFixed(1)}%</td>
                  <td className="is-num">{position.liquidity}d</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="Exposure by asset class" sub="NAV weight, not gross exposure.">
          <div className="grid gap-3">
            {grouped.map((item) => (
              <div key={item.label} className="grid gap-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[var(--at-ink-2)]">{item.label}</span>
                  <span className="font-mono font-bold text-[var(--at-ink)]">{item.value.toFixed(1)}%</span>
                </div>
                <Meter value={(item.value / 35) * 100} tone={item.value > 30 ? 'amber' : 'gold'} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Liquidity ladder" sub="Days to liquidate 90% of the demo book.">
          <div className="grid gap-3">
            {[
              ['1 day', 58.4],
              ['2–3 days', 29.2],
              ['4–7 days', 9.8],
              ['More than 7 days', 2.6],
            ].map(([label, value]) => (
              <div key={label} className="grid gap-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[var(--at-ink-2)]">{label}</span>
                  <span className="font-mono font-bold text-[var(--at-ink)]">{value}%</span>
                </div>
                <Meter value={value * 1.7} tone={value > 25 ? 'amber' : 'gold'} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[8.5px] leading-relaxed text-[var(--at-mut)]">Weighted average {DEMO.liquidityDays} days. Demo calculation.</p>
        </Panel>
      </div>

      <Panel title="Trade blotter" sub="Fills and working orders from the demo session." action={<StatusChip>Demo session</StatusChip>} flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead>
              <tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Status</th><th>Strategy</th><th>Note</th></tr>
            </thead>
            <tbody>
              {TRADES.map((trade) => (
                <tr key={trade.id}>
                  <td className="is-num">{trade.time}</td>
                  <td className="is-strong">{trade.symbol}</td>
                  <td className={trade.side === 'Buy' ? 'is-up' : 'is-down'}>{trade.side}</td>
                  <td className="is-num">{fmtQty(trade.quantity)}</td>
                  <td className="is-num">{fmtNum(trade.price, 2)}</td>
                  <td><StatusChip>{trade.status}</StatusChip></td>
                  <td>{trade.strategy}</td>
                  <td className="is-muted">{trade.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/* ── Risk ─────────────────────────────────────────────────────────── */

export function RiskSection({ onRunStress, stressRun, notify }) {
  const exportRisk = () => {
    exportRows(
      'tbc-demo-risk-pack.csv',
      ['Scenario', 'Impact', 'Note'],
      STRESS_TESTS.map((test) => [test.scenario, test.impact, test.note]),
    );
    notify('Demo risk pack exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Risk"
        title="Know the shape of the loss."
        sub="VaR, stress, concentration and liquidity on the demo book. The controls are real; the numbers are illustrative."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportRisk}>Export risk pack</AtButton>
            <AtButton variant="gold" icon={RefreshCw} onClick={onRunStress}>Run stress test</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Gauge} label="VaR 95" value={`${DEMO.var95}%`} note="1-day · demo" />
        <Kpi icon={Gauge} label="VaR 99" value={`${DEMO.var99}%`} note="1-day · demo" />
        <Kpi icon={Activity} label="Volatility" value={`${DEMO.vol}%`} note="Annualised · demo" />
        <Kpi icon={TrendingDown} label="Max drawdown" value={fmtPct(DEMO.maxDrawdown)} note="Demo calculation" tone="text-[var(--at-red)]" />
        <Kpi icon={Scale} label="Beta" value={DEMO.beta.toFixed(2)} note="To global equities" />
        <Kpi icon={Clock3} label="Liquidity" value={`${DEMO.liquidityDays}d`} note="90% of book" />
      </div>

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <span className="font-semibold text-[var(--at-amber)]">No hard breach in the demo book.</span>{' '}
        Single-position concentration is at 92% of its limit and should be watched. Last check: {stressRun}.
      </AtAlert>

      <div className="fp-grid-2">
        <Panel title="VaR trend" sub="1-day 95% VaR, demo history." action={<StatusChip>Demo history</StatusChip>}>
          <AtSparkline data={VAR_SERIES} width={620} height={112} fillColor="var(--at-mut-2)" className="w-full" />
          <div className="fp-chart-meta">
            <span>Current <strong>{DEMO.var95}%</strong> · limit <strong>3.5%</strong></span>
            <span>12 demo observations</span>
          </div>
        </Panel>
        <Panel title="Risk limits" sub="All seven limits, including the cash buffer.">
          <LimitList items={RISK_LIMITS} max={7} />
        </Panel>
      </div>

      <Panel title="Stress tests" sub="Scenario impacts on the demo book. A negative number is a loss." className="mt-3">
        <div className="fp-grid-3">
          {STRESS_TESTS.map((test) => (
            <div key={test.id} className="at-card fp-card-pad">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10.5px] font-semibold text-[var(--at-ink)]">{test.scenario}</span>
                <span className={`font-mono text-[12px] font-bold ${toneClass(test.impact)}`}>{fmtPct(test.impact)}</span>
              </div>
              <div className="mt-2"><Meter value={Math.min(100, Math.abs(test.impact) * 6)} tone={Math.abs(test.impact) > 10 ? 'red' : Math.abs(test.impact) > 5 ? 'amber' : 'gold'} /></div>
              <p className="mt-2 text-[8.5px] leading-relaxed text-[var(--at-mut)]">{test.note}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="Concentration" sub="Largest look-through exposures in the demo book.">
          <div className="grid gap-3">
            {[
              ['US equity beta', 46.2, 50],
              ['Duration', 18.4, 30],
              ['USD short', 11.6, 25],
              ['Gold', 6.8, 10],
              ['Energy', 4.9, 10],
            ].map(([label, value, limit]) => (
              <div key={label} className="grid gap-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[var(--at-ink-2)]">{label}</span>
                  <span className="font-mono font-bold text-[var(--at-ink)]">{value}% / {limit}%</span>
                </div>
                <Meter value={(value / limit) * 100} tone={value / limit > 0.9 ? 'red' : value / limit > 0.75 ? 'amber' : 'gold'} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Risk register" sub="Controls, owners and the current demo state." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Control</th><th>Owner</th><th>State</th></tr></thead>
              <tbody>
                {[
                  ['Daily VaR and limit review', 'Priya Nair', 'Complete'],
                  ['Stress test refresh', 'Priya Nair', 'Complete'],
                  ['Liquidity ladder', 'Maya Chen', 'In review'],
                  ['Concentration watch', 'Daniel Ruiz', 'Watch'],
                  ['Counterparty exposure', 'Maya Chen', 'Scheduled'],
                ].map(([control, owner, status]) => (
                  <tr key={control}><td className="is-strong">{control}</td><td>{owner}</td><td><StatusChip>{status}</StatusChip></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ── Investors ────────────────────────────────────────────────────── */

export function InvestorsSection({ investors, onOpenModal, onSelectInvestor, notify }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('All');
  const [kyc, setKyc] = useState('All');

  const types = ['All', ...Array.from(new Set(investors.map((investor) => investor.type)))];
  const filtered = investors.filter((investor) => {
    const haystack = `${investor.name} ${investor.type} ${investor.jurisdiction} ${investor.owner}`.toLowerCase();
    return (!query || haystack.includes(query.toLowerCase()))
      && (type === 'All' || investor.type === type)
      && (kyc === 'All' || investor.kyc === kyc);
  });
  const kycQueue = investors.filter((investor) => investor.kyc !== 'Approved');
  const totalCommitment = investors.reduce((sum, investor) => sum + Number(investor.commitment || 0), 0);
  const totalFunded = investors.reduce((sum, investor) => sum + Number(investor.funded || 0), 0);
  const totalUnfunded = investors.reduce((sum, investor) => sum + Number(investor.unfunded || 0), 0);

  const exportRegister = () => {
    exportRows(
      'tbc-demo-investor-register.csv',
      ['Investor', 'Type', 'Jurisdiction', 'Commitment $M', 'Funded $M', 'Unfunded $M', 'KYC', 'Status', 'Owner'],
      investors.map((investor) => [investor.name, investor.type, investor.jurisdiction, investor.commitment, investor.funded, investor.unfunded, investor.kyc, investor.status, investor.owner]),
    );
    notify('Demo investor register exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Investor relations"
        title="The LP register, with the work attached."
        sub="Commitments, capital accounts, KYC and the next action for every investor. Demo records only; no live personal data."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportRegister}>Export register</AtButton>
            <AtButton variant="gold" icon={UserPlus} onClick={() => onOpenModal('investor')}>Add investor</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Users} label="Investors" value={investors.length} note="Demo LP register" />
        <Kpi icon={CircleDollarSign} label="Commitments" value={fmtM(totalCommitment, 0)} note="Illustrative" />
        <Kpi icon={Wallet} label="Funded capital" value={fmtM(totalFunded, 1)} note="Illustrative" />
        <Kpi icon={Clock3} label="Unfunded" value={fmtM(totalUnfunded, 1)} note="Illustrative" />
        <Kpi icon={ShieldCheck} label="KYC approved" value={investors.filter((investor) => investor.kyc === 'Approved').length} note={`${kycQueue.length} in queue`} />
        <Kpi icon={Target} label="Average ticket" value={fmtM(totalCommitment / Math.max(1, investors.length), 1)} note="Demo average" />
      </div>

      <Panel title="Investor register" sub="Click an investor to open the demo record." flush action={<StatusChip>Demo data</StatusChip>}>
        <div className="fp-card-pad" style={{ paddingBottom: 0 }}>
          <div className="fp-filterbar">
            <SearchInput value={query} onChange={setQuery} placeholder="Search investor or owner" />
            <select className="at-select" value={type} onChange={(event) => setType(event.target.value)} aria-label="Filter by investor type">
              {types.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select className="at-select" value={kyc} onChange={(event) => setKyc(event.target.value)} aria-label="Filter by KYC status">
              {['All', 'Approved', 'In review', 'Expired'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{filtered.length} rows</span>
          </div>
        </div>
        <div className="fp-table-wrap" style={{ borderInline: 0, borderBottom: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead>
              <tr><th>Investor</th><th>Type</th><th>Jurisdiction</th><th>Commitment</th><th>Funded</th><th>Unfunded</th><th>KYC</th><th>Status</th><th>Owner</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={9} />}
              {filtered.map((investor) => (
                <tr key={investor.id}>
                  <td>
                    <button type="button" className="fp-row-button is-strong" onClick={() => onSelectInvestor(investor)}>
                      {investor.name}
                    </button>
                    <div className="text-[8px] text-[var(--at-mut)]">{investor.email}</div>
                  </td>
                  <td>{investor.type}</td>
                  <td>{investor.jurisdiction}</td>
                  <td className="is-num">{fmtM(investor.commitment)}</td>
                  <td className="is-num">{fmtM(investor.funded)}</td>
                  <td className="is-num">{fmtM(investor.unfunded)}</td>
                  <td><StatusChip>{investor.kyc}</StatusChip></td>
                  <td><StatusChip>{investor.status}</StatusChip></td>
                  <td>{investor.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="KYC queue" sub="Investors that need a document or review.">
          {kycQueue.length === 0 ? (
            <p className="text-[10px] text-[var(--at-mut)]">No KYC items in the queue.</p>
          ) : (
            <div className="fp-list">
              {kycQueue.map((investor) => (
                <div key={investor.id} className="fp-list-row">
                  <span className="fp-list-icon"><ShieldCheck className="h-3.5 w-3.5" /></span>
                  <div className="fp-list-copy">
                    <div className="fp-list-title">{investor.name}</div>
                    <div className="fp-list-sub">{investor.jurisdiction} · {investor.owner}</div>
                  </div>
                  <div className="fp-list-meta"><StatusChip>{investor.kyc}</StatusChip></div>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Concentration by investor type" sub="Share of demo commitments.">
          <div className="grid gap-3">
            {Array.from(investors.reduce((map, investor) => {
              map.set(investor.type, (map.get(investor.type) || 0) + investor.commitment);
              return map;
            }, new Map())).map(([label, value]) => (
              <div key={label} className="grid gap-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[var(--at-ink-2)]">{label}</span>
                  <span className="font-mono font-bold text-[var(--at-ink)]">{((value / totalCommitment) * 100).toFixed(1)}%</span>
                </div>
                <Meter value={(value / totalCommitment) * 100} tone={value / totalCommitment > 0.4 ? 'amber' : 'gold'} />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Fundraising pipeline" sub="Prospects, next steps and probability-weighted commitments." className="mt-3" flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Prospect</th><th>Type</th><th>Stage</th><th>Commitment</th><th>Probability</th><th>Owner</th><th>Next step</th><th>Date</th></tr></thead>
            <tbody>
              {PIPELINE.map((item) => (
                <tr key={item.id}>
                  <td className="is-strong">{item.name}</td>
                  <td>{item.type}</td>
                  <td><StatusChip>{item.stage}</StatusChip></td>
                  <td className="is-num">{fmtM(item.commitment)}</td>
                  <td className="is-num">{item.probability}%</td>
                  <td>{item.owner}</td>
                  <td>{item.next}</td>
                  <td className="is-num">{item.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/* ── Capital ──────────────────────────────────────────────────────── */

export function CapitalSection({ capitalCalls, onOpenModal, notify }) {
  const [calc, setCalc] = useState({ commitment: 25, grossReturn: 12, years: 3, mgmtFee: 1.5, incentive: 20, hurdle: 8 });
  const updateCalc = (name, value) => setCalc((current) => ({ ...current, [name]: value }));
  const managementFees = (Number(calc.commitment) * (Number(calc.mgmtFee) / 100) * Number(calc.years));
  const grossProfit = Number(calc.commitment) * (Number(calc.grossReturn) / 100) * Number(calc.years);
  const hurdleAmount = Number(calc.commitment) * (Number(calc.hurdle) / 100) * Number(calc.years);
  const incentive = Math.max(0, grossProfit - hurdleAmount) * (Number(calc.incentive) / 100);
  const netProfit = grossProfit - managementFees - incentive;
  const netReturn = (netProfit / Math.max(1, Number(calc.commitment))) * 100;

  const totalCallAmount = capitalCalls.reduce((sum, call) => sum + Number(call.amount || 0), 0);
  const fundedCallAmount = capitalCalls.reduce((sum, call) => sum + (Number(call.amount || 0) * Number(call.funded || 0)) / 100, 0);
  const callFunding = (fundedCallAmount / Math.max(1, totalCallAmount)) * 100;
  const openCalls = capitalCalls.filter((call) => call.status === 'Open').length;

  const exportLedger = () => {
    exportRows(
      'tbc-demo-capital-ledger.csv',
      ['Reference', 'Date', 'Purpose', 'Amount $M', 'Due', 'Funded %', 'Status'],
      capitalCalls.map((call) => [call.ref, call.date, call.purpose, call.amount, call.due, call.funded, call.status]),
    );
    notify('Demo capital ledger exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Capital"
        title="Capital calls, pipeline and terms."
        sub="A fund lives on commitments, calls, distributions and a fee waterfall. This workspace exercises all four without pretending the terms are live."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportLedger}>Export ledger</AtButton>
            <AtButton variant="gold" icon={Plus} onClick={() => onOpenModal('capitalCall')}>Create capital call</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={CircleDollarSign} label="Commitments" value={fmtM(DEMO.commitments, 0)} note="Demo total" />
        <Kpi icon={Wallet} label="Funded" value={fmtM(DEMO.funded)} note="Demo total" />
        <Kpi icon={Clock3} label="Unfunded" value={fmtM(DEMO.unfunded)} note="Demo total" />
        <Kpi icon={Activity} label="Open calls" value={openCalls} note="Needs follow-up" tone={openCalls ? 'text-[var(--at-amber)]' : undefined} />
        <Kpi icon={ArrowUpRight} label="Distributions" value={fmtM(DISTRIBUTIONS.reduce((sum, item) => sum + item.amount, 0), 1)} note="Demo history" />
        <Kpi icon={Target} label="Call funding" value={`${Math.round(callFunding)}%`} note="Weighted demo" />
      </div>

      <div className="fp-grid-2 fp-grid-2--split">
        <Panel title="Capital calls" sub="Calls issued against demo commitments." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Reference</th><th>Date</th><th>Purpose</th><th>Amount</th><th>Due</th><th>Funded</th><th>Status</th></tr></thead>
              <tbody>
                {capitalCalls.map((call) => (
                  <tr key={call.id}>
                    <td className="is-strong">{call.ref}</td>
                    <td className="is-num">{call.date}</td>
                    <td>{call.purpose}</td>
                    <td className="is-num">{fmtM(call.amount)}</td>
                    <td className="is-num">{call.due}</td>
                    <td className="is-num">{call.funded}%</td>
                    <td><StatusChip>{call.status}</StatusChip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Distributions" sub="Demo distribution history." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Reference</th><th>Date</th><th>Amount</th><th>Per unit</th><th>Status</th></tr></thead>
              <tbody>
                {DISTRIBUTIONS.map((item) => (
                  <tr key={item.id}>
                    <td className="is-strong">{item.ref}</td>
                    <td className="is-num">{item.date}</td>
                    <td className="is-num">{fmtM(item.amount)}</td>
                    <td className="is-num">{fmtNum(item.perUnit, 1)}</td>
                    <td><StatusChip>{item.status}</StatusChip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Fundraising pipeline" sub="Probability-weighted view of the next commitments." className="mt-3" flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Prospect</th><th>Stage</th><th>Commitment</th><th>Probability</th><th>Weighted</th><th>Owner</th><th>Next step</th></tr></thead>
            <tbody>
              {PIPELINE.map((item) => (
                <tr key={item.id}>
                  <td className="is-strong">{item.name}</td>
                  <td><StatusChip>{item.stage}</StatusChip></td>
                  <td className="is-num">{fmtM(item.commitment)}</td>
                  <td className="is-num">{item.probability}%</td>
                  <td className="is-num">{fmtM(item.commitment * (item.probability / 100))}</td>
                  <td>{item.owner}</td>
                  <td>{item.next}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Fee & waterfall calculator"
        sub="Illustrative only. No fund terms have been set and no investor offering exists."
        className="mt-3"
        action={<StatusChip>Illustrative</StatusChip>}
      >
        <div className="fp-settings-grid">
          {[
            ['commitment', 'Commitment ($M)', 1],
            ['grossReturn', 'Gross return (% p.a.)', 1],
            ['years', 'Years', 0],
            ['mgmtFee', 'Management fee (%)', 2],
            ['incentive', 'Incentive fee (%)', 0],
            ['hurdle', 'Hurdle (%)', 1],
          ].map(([name, label, step]) => (
            <div key={name} className="fp-field">
              <label htmlFor={`calc-${name}`}>{label}</label>
              <input
                id={`calc-${name}`}
                className="at-input"
                type="number"
                step={step}
                min="0"
                value={calc[name]}
                onChange={(event) => updateCalc(name, event.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          {[
            ['Management fees', fmtM(managementFees, 2)],
            ['Incentive fees', fmtM(incentive, 2)],
            ['Net profit', fmtM(netProfit, 2)],
            ['Net return', fmtPct(netReturn)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-[var(--at-line-soft)] bg-[var(--at-soft)] p-2.5">
              <div className="font-mono text-[7px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{label}</div>
              <div className="mt-1 font-mono text-[13px] font-bold text-[var(--at-ink)]">{value}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[8.5px] leading-relaxed text-[var(--at-mut)]">
          The calculator uses a simple annual management fee and a hurdle before incentive. It does not model high-water marks, crystallization, expenses, taxes or carry. It is a demo tool, not an offering document.
        </p>
      </Panel>
    </>
  );
}

/* ── Research ─────────────────────────────────────────────────────── */

export function ResearchSection({ notes, onOpenModal, notify }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const filtered = notes.filter((note) => {
    const haystack = `${note.title} ${note.author} ${note.tags.join(' ')} ${note.linked}`.toLowerCase();
    return (!query || haystack.includes(query.toLowerCase())) && (status === 'All' || note.status === status);
  });

  const exportNotes = () => {
    exportRows(
      'tbc-demo-research-notes.csv',
      ['Title', 'Author', 'Date', 'Tags', 'Conviction', 'Status', 'Linked position', 'Summary'],
      notes.map((note) => [note.title, note.author, note.date, note.tags.join(' / '), note.conviction, note.status, note.linked, note.summary]),
    );
    notify('Demo research notes exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Research"
        title="The thesis before the trade."
        sub="Notes, trade ideas and the macro dashboard a fund uses to defend a position. Demo content only."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportNotes}>Export notes</AtButton>
            <AtButton variant="gold" icon={Plus} onClick={() => onOpenModal('research')}>Add note</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={BookOpen} label="Research notes" value={notes.length} note="Demo library" />
        <Kpi icon={CheckCircle2} label="Published" value={notes.filter((note) => note.status === 'Published').length} note="Demo library" />
        <Kpi icon={Sparkles} label="High conviction" value={notes.filter((note) => note.conviction === 'High').length} note="Demo library" />
        <Kpi icon={Target} label="Ideas in book" value={TRADE_IDEAS.filter((idea) => idea.status === 'In book').length} note="Demo pipeline" />
        <Kpi icon={Clock3} label="Watching" value={TRADE_IDEAS.filter((idea) => idea.status === 'Watching').length} note="Demo pipeline" />
        <Kpi icon={Pencil} label="Drafts" value={notes.filter((note) => note.status === 'Draft').length} note="Needs review" tone="text-[var(--at-amber)]" />
      </div>

      <Panel title="Research library" sub="Filter by status or search the thesis." action={<StatusChip>Demo content</StatusChip>}>
        <div className="fp-filterbar">
          <SearchInput value={query} onChange={setQuery} placeholder="Search note, author or tag" />
          <select className="at-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by note status">
            {['All', 'Published', 'In review', 'Draft'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{filtered.length} notes</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.length === 0 && <p className="text-[10px] text-[var(--at-mut)]">No notes match the current filters.</p>}
          {filtered.map((note) => (
            <article key={note.id} className="rounded-xl border border-[var(--at-line-soft)] bg-[var(--at-soft)] p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[11px] font-semibold leading-snug text-[var(--at-ink)]">{note.title}</h3>
                <StatusChip>{note.status}</StatusChip>
              </div>
              <p className="mt-2 text-[9px] leading-relaxed text-[var(--at-mut)]">{note.summary}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {note.tags.map((tag) => <AtBadge key={tag} tone="blue">{tag}</AtBadge>)}
                <AtBadge tone={note.conviction === 'High' ? 'green' : note.conviction === 'Medium' ? 'amber' : 'muted'}>{note.conviction}</AtBadge>
                <span className="ml-auto font-mono text-[7.5px] uppercase tracking-[0.08em] text-[var(--at-mut)]">{note.author} · {note.date}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--at-line-soft)] pt-2">
                <span className="font-mono text-[8px] text-[var(--at-mut)]">Linked: <strong className="text-[var(--at-ink-2)]">{note.linked}</strong></span>
                <button type="button" className="text-[8px] font-semibold text-[var(--at-gold)]" onClick={() => notify('Demo note opened. No external research file is attached.')}>Open note</button>
              </div>
            </article>
          ))}
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="Macro dashboard" sub="Demo indicators that frame the book.">
          <div className="grid gap-2 sm:grid-cols-2">
            {MACRO_INDICATORS.map((item) => (
              <div key={item.label} className="rounded-lg border border-[var(--at-line-soft)] bg-[var(--at-soft)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{item.label}</span>
                  {item.trend === 'up' ? <TrendingUp className="h-3 w-3 text-[var(--at-green)]" /> : item.trend === 'down' ? <TrendingDown className="h-3 w-3 text-[var(--at-red)]" /> : <Activity className="h-3 w-3 text-[var(--at-mut)]" />}
                </div>
                <div className="mt-1 font-mono text-[13px] font-bold text-[var(--at-ink)]">{item.value}</div>
                <div className="mt-0.5 text-[8px] text-[var(--at-mut)]">{item.note}</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Trade ideas" sub="The idea pipeline, from research to book." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Idea</th><th>Catalyst</th><th>Status</th><th>Owner</th></tr></thead>
              <tbody>
                {TRADE_IDEAS.map((idea) => (
                  <tr key={idea.id}>
                    <td>
                      <div className="is-strong">{idea.idea}</div>
                      <div className="text-[8px] text-[var(--at-mut)]">{idea.invalidation}</div>
                    </td>
                    <td>{idea.catalyst}</td>
                    <td><StatusChip>{idea.status}</StatusChip></td>
                    <td>{idea.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ── Compliance ───────────────────────────────────────────────────── */

export function ComplianceSection({ compliance, preclearance, onUpdateCompliance, onUpdatePreclearance, notify }) {
  const openItems = compliance.filter((item) => !/complete/i.test(item.status)).length;
  const pending = preclearance.filter((item) => item.status === 'Pending').length;

  const openReview = () => {
    const target = document.getElementById('compliance-audit-trail');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.add('fp-panel-highlight');
      window.setTimeout(() => target.classList.remove('fp-panel-highlight'), 1800);
    }
    notify('Demo compliance review opened. No filing has been submitted.');
  };

  const exportAudit = () => {
    exportRows(
      'tbc-demo-compliance-calendar.csv',
      ['Item', 'Owner', 'Due', 'Status', 'Category'],
      compliance.map((item) => [item.item, item.owner, item.due, item.status, item.category]),
    );
    notify('Demo compliance calendar exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Compliance"
        title="The controls that keep the licence."
        sub="Calendar, restricted list, pre-clearance, incidents and audit trail. Demo records only; this is not legal or regulatory advice."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportAudit}>Export calendar</AtButton>
            <AtButton variant="gold" icon={ShieldCheck} onClick={openReview}>Open review</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={ListChecks} label="Open items" value={openItems} note="Demo calendar" tone={openItems ? 'text-[var(--at-amber)]' : undefined} />
        <Kpi icon={CalendarClock} label="Due this month" value={compliance.filter((item) => /Dec 2026/.test(item.due)).length} note="Demo calendar" />
        <Kpi icon={ClipboardCheck} label="Attestations" value="6 / 6" note="Code of Ethics" tone="text-[var(--at-green)]" />
        <Kpi icon={LockKeyhole} label="Restricted names" value={RESTRICTED_LIST.length} note="Demo list" />
        <Kpi icon={Clock3} label="Pre-clearance" value={pending} note="Pending review" tone={pending ? 'text-[var(--at-amber)]' : undefined} />
        <Kpi icon={AlertTriangle} label="Incidents" value={INCIDENTS.length} note="Demo log" />
      </div>

      <AtAlert icon={ShieldCheck} tone="amber" className="mb-3">
        <span className="font-semibold text-[var(--at-amber)]">This is a demo compliance workspace.</span>{' '}
        It does not file with a regulator, execute KYC or replace a compliance officer. Open items are illustrative.
      </AtAlert>

      <div className="fp-grid-2 fp-grid-2--split">
        <Panel title="Compliance calendar" sub="Owner, due date and state." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Item</th><th>Category</th><th>Owner</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {compliance.map((item) => (
                  <tr key={item.id}>
                    <td className="is-strong">{item.item}</td>
                    <td>{item.category}</td>
                    <td>{item.owner}</td>
                    <td className="is-num">{item.due}</td>
                    <td><StatusChip>{item.status}</StatusChip></td>
                    <td>
                      {/complete/i.test(item.status) ? (
                        <span className="text-[8px] text-[var(--at-mut)]">Closed</span>
                      ) : (
                        <button type="button" className="text-[8px] font-semibold text-[var(--at-gold)]" onClick={() => onUpdateCompliance(item.id)}>Mark complete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Pre-clearance" sub="Approve or deny demo requests." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Requester</th><th>Security</th><th>Side</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {preclearance.map((item) => (
                  <tr key={item.id}>
                    <td className="is-strong">{item.requester}</td>
                    <td>{item.security}</td>
                    <td>{item.side}</td>
                    <td><StatusChip>{item.status}</StatusChip></td>
                    <td>
                      {item.status === 'Pending' ? (
                        <span className="flex gap-1.5">
                          <button type="button" className="text-[8px] font-semibold text-[var(--at-green)]" onClick={() => onUpdatePreclearance(item.id, 'Approved')}>Approve</button>
                          <button type="button" className="text-[8px] font-semibold text-[var(--at-red)]" onClick={() => onUpdatePreclearance(item.id, 'Denied')}>Deny</button>
                        </span>
                      ) : <span className="text-[8px] text-[var(--at-mut)]">Closed</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Restricted list" sub="Names with a demo restriction or watch." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Name</th><th>Reason</th><th>Added</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody>
                {RESTRICTED_LIST.map((item) => (
                  <tr key={item.id}><td className="is-strong">{item.name}</td><td>{item.reason}</td><td className="is-num">{item.added}</td><td className="is-num">{item.expiry}</td><td><StatusChip>{item.status}</StatusChip></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Incidents" sub="Operational and compliance incidents.">
          <div className="fp-list">
            {INCIDENTS.map((incident) => (
              <div key={incident.id} className="fp-list-row">
                <span className="fp-list-icon"><AlertTriangle className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{incident.title}</div>
                  <div className="fp-list-sub">{incident.date} · {incident.owner}</div>
                </div>
                <div className="fp-list-meta"><StatusChip>{incident.severity}</StatusChip><div className="mt-1"><StatusChip>{incident.status}</StatusChip></div></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel id="compliance-audit-trail" title="Audit trail" sub="The demo record of who changed what." className="mt-3" flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Detail</th></tr></thead>
            <tbody>
              {[
                ['09:32', 'Daniel Ruiz', 'Trade note added', 'ES · added after cash open held the prior high.'],
                ['10:14', 'Priya Nair', 'Risk check run', 'Gold position moved inside the 7% limit.'],
                ['11:05', 'Maya Chen', 'Investor updated', 'Atlas Private Wealth · KYC moved to in review.'],
                ['13:18', 'Daniel Ruiz', 'Order staged', 'BRN · 80 lots, 40 filled.'],
                ['14:02', 'Priya Nair', 'Risk trim', 'NQ · reduced 4 contracts into the close.'],
                ['17:00', 'System', 'NAV snapshot', 'Demo NAV marked at 1068.4.'],
              ].map(([time, actor, action, detail]) => (
                <tr key={`${time}-${actor}`}><td className="is-num">{time}</td><td>{actor}</td><td className="is-strong">{action}</td><td>{detail}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/* ── Documents ────────────────────────────────────────────────────── */

export function DocumentsSection({ documents, onOpenModal, notify }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const categories = ['All', ...Array.from(new Set(documents.map((document) => document.category)))];
  const filtered = documents.filter((document) => {
    const haystack = `${document.name} ${document.category} ${document.owner} ${document.access}`.toLowerCase();
    return (!query || haystack.includes(query.toLowerCase()))
      && (category === 'All' || document.category === category)
      && (status === 'All' || document.status === status);
  });

  const exportIndex = () => {
    exportRows(
      'tbc-demo-document-index.csv',
      ['Name', 'Category', 'Status', 'Version', 'Owner', 'Updated', 'Access'],
      documents.map((document) => [document.name, document.category, document.status, document.version, document.owner, document.updated, document.access]),
    );
    notify('Demo document index exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Documents"
        title="The fund’s paper trail."
        sub="Offering documents, policies, investor packs and the controls around them. No file is attached in this demo workspace."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportIndex}>Export index</AtButton>
            <AtButton variant="gold" icon={Upload} onClick={() => onOpenModal('document')}>Add document</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={FileText} label="Documents" value={documents.length} note="Demo index" />
        <Kpi icon={Pencil} label="Drafts" value={documents.filter((document) => document.status === 'Draft').length} note="Need review" tone="text-[var(--at-amber)]" />
        <Kpi icon={FileCheck2} label="Final" value={documents.filter((document) => document.status === 'Final').length} note="Approved" tone="text-[var(--at-green)]" />
        <Kpi icon={Clock3} label="In review" value={documents.filter((document) => document.status === 'In review').length} note="Demo queue" />
        <Kpi icon={Users} label="Investor-facing" value={documents.filter((document) => document.access === 'Investors').length} note="Demo access tag" />
        <Kpi icon={LockKeyhole} label="Founder-only" value={documents.filter((document) => document.access === 'Founders').length} note="Demo access tag" />
      </div>

      <Panel title="Document library" sub="Search, filter and open a demo record." flush action={<StatusChip>No files attached</StatusChip>}>
        <div className="fp-card-pad" style={{ paddingBottom: 0 }}>
          <div className="fp-filterbar">
            <SearchInput value={query} onChange={setQuery} placeholder="Search document or owner" />
            <select className="at-select" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select className="at-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
              {['All', 'Draft', 'In review', 'Final', 'Not applicable'].map((item) => <option key={item}>{item}</option>)}
            </select>
            <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{filtered.length} rows</span>
          </div>
        </div>
        <div className="fp-table-wrap" style={{ borderInline: 0, borderBottom: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Document</th><th>Category</th><th>Status</th><th>Version</th><th>Owner</th><th>Updated</th><th>Access</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={8} />}
              {filtered.map((document) => (
                <tr key={document.id}>
                  <td className="is-strong">{document.name}</td>
                  <td>{document.category}</td>
                  <td><StatusChip>{document.status}</StatusChip></td>
                  <td className="is-num">{document.version}</td>
                  <td>{document.owner}</td>
                  <td className="is-num">{document.updated}</td>
                  <td><AtBadge tone={document.access === 'Founders' ? 'amber' : 'blue'}>{document.access}</AtBadge></td>
                  <td>
                    <button type="button" className="text-[8px] font-semibold text-[var(--at-gold)]" onClick={() => notify('Demo document selected. No file is attached in this workspace.')}>Open</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="Document controls" sub="The controls a fund needs before a document leaves the building.">
          <div className="fp-list">
            {[
              ['Version control', 'Every draft carries an owner, version and status.', 'Active'],
              ['Access tagging', 'Founder, investor and all-staff views are separated.', 'Active'],
              ['E-signature', 'Subscription and side-letter execution is a demo integration.', 'Demo'],
              ['Retention', 'Seven-year retention is proposed, not configured.', 'Proposed'],
              ['Data room', 'No external data room is connected in this workspace.', 'Not connected'],
            ].map(([title, sub, status]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><LockKeyhole className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{sub}</div></div>
                <div className="fp-list-meta"><StatusChip>{status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Required fund documents" sub="A formation checklist, honestly marked.">
          <div className="fp-list">
            {[
              ['Private placement memorandum', 'Draft'],
              ['Limited partnership agreement', 'Draft'],
              ['Subscription agreement', 'Draft'],
              ['Investment management agreement', 'Not started'],
              ['Compliance manual', 'Final'],
              ['Code of ethics', 'Final'],
              ['Business continuity plan', 'Final'],
              ['Audited financial statements', 'Not applicable'],
            ].map(([title, status]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><FileText className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">Demo checklist item</div></div>
                <div className="fp-list-meta"><StatusChip>{status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ── Reports ──────────────────────────────────────────────────────── */

export function ReportsSection({ reports, onOpenModal, onCreateReport, notify }) {
  const [reportType, setReportType] = useState('Monthly investor letter');
  const [period, setPeriod] = useState('Nov 2026');
  const [coverNote, setCoverNote] = useState('');

  const createDraft = () => {
    const type = /risk/i.test(reportType) ? 'Risk'
      : /nav/i.test(reportType) ? 'Operations'
        : /compliance/i.test(reportType) ? 'Compliance'
          : /attribution/i.test(reportType) ? 'Investor'
            : 'Investor';
    onCreateReport({ name: reportType, period, type, owner: 'Elena Rossi', note: coverNote });
    setCoverNote('');
  };

  const exportIndex = () => {
    exportRows(
      'tbc-demo-report-index.csv',
      ['Report', 'Period', 'Type', 'Status', 'Owner', 'Updated'],
      reports.map((report) => [report.name, report.period, report.type, report.status, report.owner, report.updated]),
    );
    notify('Demo report index exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Reporting"
        title="The pack that goes to investors."
        sub="Investor letters, NAV packs, performance attribution, risk and regulatory reports. Generate a demo draft and inspect the workflow."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportIndex}>Export index</AtButton>
            <AtButton variant="gold" icon={Plus} onClick={() => onOpenModal('report')}>Generate report</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={BarChart3} label="Reports" value={reports.length} note="Demo index" />
        <Kpi icon={CheckCircle2} label="Ready" value={reports.filter((report) => report.status === 'Ready').length} note="Demo index" tone="text-[var(--at-green)]" />
        <Kpi icon={Pencil} label="Drafts" value={reports.filter((report) => report.status === 'Draft').length} note="Need review" tone="text-[var(--at-amber)]" />
        <Kpi icon={Clock3} label="In progress" value={reports.filter((report) => report.status === 'In progress').length} note="Demo queue" />
        <Kpi icon={CalendarClock} label="Last NAV pack" value="30 Nov" note="Demo date" />
        <Kpi icon={Mail} label="Next letter" value="15 Dec" note="Demo date" />
      </div>

      <div className="fp-grid-2">
        <Panel title="Report builder" sub="Choose a report type and period. The demo will create a draft row.">
          <div className="fp-settings-grid">
            <div className="fp-field">
              <label htmlFor="report-type">Report type</label>
              <select id="report-type" className="at-select" value={reportType} onChange={(event) => setReportType(event.target.value)}>
                {['Monthly investor letter', 'NAV pack', 'Performance attribution', 'Risk report', 'Form PF working paper', 'Quarterly compliance report'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="fp-field">
              <label htmlFor="report-period">Period</label>
              <select id="report-period" className="at-select" value={period} onChange={(event) => setPeriod(event.target.value)}>
                {['Nov 2026', 'Q4 2026', 'FY 2026'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="fp-field fp-field--full">
              <label htmlFor="report-note">Cover note</label>
              <textarea id="report-note" className="at-textarea" rows={2} placeholder="Optional demo note for the reviewer." value={coverNote} onChange={(event) => setCoverNote(event.target.value)} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <AtButton variant="gold" icon={Sparkles} onClick={createDraft}>Create draft</AtButton>
            <AtButton variant="quiet" onClick={() => notify('Demo report preview opened. No PDF is generated in this workspace.')}>Preview pack</AtButton>
          </div>
          <p className="mt-3 text-[8.5px] leading-relaxed text-[var(--at-mut)]">A generated report is a demo row, not an audited statement or an investor communication.</p>
        </Panel>
        <Panel title="Reporting calendar" sub="The next deliverables.">
          <div className="fp-list">
            {[
              ['15 Dec 2026', 'November investor letter', 'Elena Rossi'],
              ['05 Jan 2027', 'Q4 2026 risk report', 'Priya Nair'],
              ['15 Jan 2027', 'Form PF working paper', 'Sam Okafor'],
              ['31 Jan 2027', 'Annual audit planning', 'Maya Chen'],
              ['15 Feb 2027', 'Q4 2026 compliance report', 'Sam Okafor'],
            ].map(([date, title, owner]) => (
              <div key={`${date}-${title}`} className="fp-list-row">
                <span className="fp-list-icon"><CalendarClock className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{owner}</div></div>
                <div className="fp-list-meta">{date}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Recent reports" sub="Every row is a demo record." className="mt-3" flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Report</th><th>Period</th><th>Type</th><th>Status</th><th>Owner</th><th>Updated</th><th>Action</th></tr></thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td className="is-strong" title={report.note || undefined}>{report.name}</td>
                  <td>{report.period}</td>
                  <td>{report.type}</td>
                  <td><StatusChip>{report.status}</StatusChip></td>
                  <td>{report.owner}</td>
                  <td className="is-num">{report.updated}</td>
                  <td><button type="button" className="text-[8px] font-semibold text-[var(--at-gold)]" onClick={() => notify('Demo report opened. No PDF is attached.')}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/* ── Operations ───────────────────────────────────────────────────── */

export function OperationsSection({ notify }) {
  const [recons, setRecons] = useState(RECONCILIATIONS);

  const runRecon = () => {
    setRecons((current) => current.map((item) => ({ ...item, status: 'Demo reconciled', difference: 0, updated: 'Just now' })));
    notify('Demo reconciliation completed. No live administrator or broker was contacted.');
  };

  const exportOps = () => {
    exportRows(
      'tbc-demo-operations-pack.csv',
      ['Item', 'Source', 'Status', 'Difference', 'Updated'],
      recons.map((item) => [item.item, item.source, item.status, item.difference ?? '', item.updated]),
    );
    notify('Demo operations pack exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Operations"
        title="The plumbing behind the NAV."
        sub="Service providers, reconciliations, fees and settlement. The fund is not formed, so every appointment below is honestly marked."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportOps}>Export ops pack</AtButton>
            <AtButton variant="gold" icon={RefreshCw} onClick={runRecon}>Run reconciliation</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={CheckCircle2} label="Cash recon" value="Demo" note="No live broker" tone="text-[var(--at-amber)]" />
        <Kpi icon={CheckCircle2} label="Position recon" value="Demo" note="No live broker" tone="text-[var(--at-amber)]" />
        <Kpi icon={Clock3} label="NAV recon" value="Pending" note="No administrator" tone="text-[var(--at-red)]" />
        <Kpi icon={AlertTriangle} label="Open incidents" value={INCIDENTS.filter((item) => item.status === 'Open').length} note="Demo log" />
        <Kpi icon={Building2} label="Service providers" value={`0 / 6`} note="Appointed" />
        <Kpi icon={Wallet} label="Operating fees" value={fmtM(FEE_LINES.reduce((sum, line) => sum + line.amount, 0), 1)} note="Demo estimate" />
      </div>

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <span className="font-semibold text-[var(--at-amber)]">No service provider has been appointed.</span>{' '}
        Prime broker, administrator, auditor, legal, tax and compliance roles are shortlist items, not live relationships.
      </AtAlert>

      <div className="fp-grid-2 fp-grid-2--split">
        <Panel title="Reconciliations" sub="Run the demo reconciliation to clear the queue." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Item</th><th>Source</th><th>Status</th><th>Difference</th><th>Updated</th></tr></thead>
              <tbody>
                {recons.map((item) => (
                  <tr key={item.id}>
                    <td className="is-strong">{item.item}</td>
                    <td>{item.source}</td>
                    <td><StatusChip>{item.status}</StatusChip></td>
                    <td className="is-num">{item.difference == null ? '—' : fmtM(item.difference, 2)}</td>
                    <td className="is-num">{item.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Service providers" sub="Shortlist status, not appointments." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Role</th><th>Provider</th><th>Status</th><th>Owner</th></tr></thead>
              <tbody>
                {SERVICE_PROVIDERS.map((provider) => (
                  <tr key={provider.id}>
                    <td className="is-strong">{provider.role}</td>
                    <td>{provider.name}</td>
                    <td><StatusChip>{provider.status}</StatusChip></td>
                    <td>{provider.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Fee run" sub="Illustrative annual operating expenses." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Line</th><th>Basis</th><th>Amount</th></tr></thead>
              <tbody>
                {FEE_LINES.map((line) => (
                  <tr key={line.label}><td className="is-strong">{line.label}</td><td>{line.basis}</td><td className="is-num">{fmtM(line.amount, 1)}</td></tr>
                ))}
                <tr><td className="is-strong">Total</td><td className="is-muted">Demo estimate</td><td className="is-num is-strong">{fmtM(FEE_LINES.reduce((sum, line) => sum + line.amount, 0), 1)}</td></tr>
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Trade lifecycle" sub="The operating path from fill to reconciliation.">
          <div className="fp-list">
            {[
              ['Execute', 'Order staged and filled in the demo blotter', 'Complete'],
              ['Confirm', 'Broker confirmation matched', 'Demo'],
              ['Allocate', 'Position and strategy tags applied', 'Demo'],
              ['Settle', 'Cash and custody movement', 'Pending'],
              ['Reconcile', 'Positions, cash and NAV checked', 'Pending'],
            ].map(([title, sub, status]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><RefreshCw className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{sub}</div></div>
                <div className="fp-list-meta"><StatusChip>{status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ── Team ─────────────────────────────────────────────────────────── */

export function TeamSection({ team, onOpenModal, notify }) {
  const exportTeam = () => {
    exportRows(
      'tbc-demo-team-access.csv',
      ['Name', 'Role', 'Email', 'Access', 'Status'],
      team.map((member) => [member.name, member.role, member.email, member.access, member.status]),
    );
    notify('Demo access list exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Team & access"
        title="Who can see what."
        sub="Seats, roles, permissions and the access review a fund needs before an investor data room opens."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportTeam}>Export access list</AtButton>
            <AtButton variant="gold" icon={UserPlus} onClick={() => onOpenModal('team')}>Invite member</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Users} label="Team seats" value={team.length} note="Demo seats" />
        <Kpi icon={ShieldCheck} label="Admins" value={team.filter((member) => member.access === 'Admin').length} note="Demo access" />
        <Kpi icon={Users} label="Demo seats" value={team.filter((member) => member.status === 'Demo seat').length} note="No live accounts" />
        <Kpi icon={Mail} label="Pending invites" value="0" note="Demo workspace" />
        <Kpi icon={Layers} label="Roles" value={ROLE_MATRIX.length} note="Permission matrix" />
        <Kpi icon={CalendarClock} label="Access review" value="Q4" note="Quarterly review" />
      </div>

      <Panel title="Team" sub="Every seat is a demo record, not a live user account." flush>
        <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="fp-table">
            <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Access</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {team.map((member) => (
                <tr key={member.id}>
                  <td>
                    <span className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-[var(--at-gold-soft)] font-mono text-[8px] font-bold text-[var(--at-gold)]">{initials(member.name)}</span>
                      <span className="is-strong">{member.name}</span>
                    </span>
                  </td>
                  <td>{member.role}</td>
                  <td className="is-muted">{member.email}</td>
                  <td><AtBadge tone={member.access === 'Admin' ? 'gold' : 'blue'}>{member.access}</AtBadge></td>
                  <td><StatusChip>{member.status}</StatusChip></td>
                  <td><button type="button" className="text-[8px] font-semibold text-[var(--at-gold)]" onClick={() => notify('Demo seat selected. No live user account is changed.')}>Manage</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="fp-grid-2">
        <Panel title="Role matrix" sub="A compact view of module access." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Role</th><th>Portfolio</th><th>Investors</th><th>Compliance</th><th>Documents</th><th>Settings</th></tr></thead>
              <tbody>
                {ROLE_MATRIX.map((role) => (
                  <tr key={role.role}>
                    <td className="is-strong">{role.role}</td>
                    {['portfolio', 'investors', 'compliance', 'documents', 'settings'].map((key) => (
                      <td key={key}>{role[key] ? <Check className="h-3.5 w-3.5 text-[var(--at-green)]" /> : <X className="h-3.5 w-3.5 text-[var(--at-mut-2)]" />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Access review" sub="The next review items.">
          <div className="fp-list">
            {[
              ['Quarterly access review', 'All seats and roles reviewed by the COO.', 'Scheduled'],
              ['Investor data room', 'No external data room is connected.', 'Not connected'],
              ['Two-factor authentication', 'Demo workspace does not enforce 2FA.', 'Proposed'],
              ['Offboarding checklist', 'Access removal and document hand-back.', 'Draft'],
            ].map(([title, sub, status]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><LockKeyhole className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{sub}</div></div>
                <div className="fp-list-meta"><StatusChip>{status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ── Settings ─────────────────────────────────────────────────────── */

export function SettingsSection({ settings, notifications, onSaveSettings, onToggleNotification, onResetSettings, notify }) {
  const [form, setForm] = useState({ ...settings });
  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const save = () => {
    onSaveSettings(form);
    notify('Demo fund settings saved to this session.');
  };

  const exportWorkspace = () => {
    downloadJson('tbc-fund-portal-settings-demo.json', {
      note: 'Illustrative demo configuration. No fund vehicle or offering exists.',
      settings: form,
      notifications,
    });
    notify('Demo workspace settings exported.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Settings"
        title="The fund’s operating configuration."
        sub="Profile, fee terms, notifications and integrations. Demo configuration only; no live fund terms or investor offering exist."
        actions={(
          <>
            <AtButton variant="outline" icon={RefreshCw} onClick={() => { onResetSettings(); setForm({ ...DEFAULT_SETTINGS }); notify('Demo settings reset.'); }}>Reset demo</AtButton>
            <AtButton variant="gold" icon={Check} onClick={save}>Save changes</AtButton>
          </>
        )}
      />

      <div className="fp-grid-2">
        <Panel title="Fund profile" sub="The legal and reporting identity.">
          <div className="fp-settings-grid">
            {[
              ['fundName', 'Fund name', 'text'],
              ['strategy', 'Strategy', 'text'],
              ['domicile', 'Domicile', 'text'],
              ['baseCurrency', 'Base currency', 'text'],
              ['fiscalYearEnd', 'Fiscal year end', 'text'],
              ['reportingCadence', 'Reporting cadence', 'select'],
              ['timezone', 'Timezone', 'text'],
            ].map(([name, label, type]) => (
              <div key={name} className={`fp-field ${name === 'strategy' ? 'fp-field--full' : ''}`}>
                <label htmlFor={`settings-${name}`}>{label}</label>
                {type === 'select' ? (
                  <select id={`settings-${name}`} className="at-select" value={form[name]} onChange={(event) => update(name, event.target.value)}>
                    {['Monthly', 'Quarterly', 'Semi-annual'].map((item) => <option key={item}>{item}</option>)}
                  </select>
                ) : (
                  <input id={`settings-${name}`} className="at-input" value={form[name]} onChange={(event) => update(name, event.target.value)} />
                )}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Fee structure" sub="Illustrative terms, not an offering.">
          <div className="fp-settings-grid">
            {[
              ['managementFee', 'Management fee (%)', 0.1],
              ['incentiveFee', 'Incentive fee (%)', 1],
              ['hurdle', 'Hurdle (%)', 0.5],
            ].map(([name, label, step]) => (
              <div key={name} className="fp-field">
                <label htmlFor={`settings-${name}`}>{label}</label>
                <input id={`settings-${name}`} className="at-input" type="number" step={step} min="0" value={form[name]} onChange={(event) => update(name, event.target.value)} />
              </div>
            ))}
            <div className="fp-field">
              <label htmlFor="settings-crystallization">Crystallization</label>
              <select id="settings-crystallization" className="at-select" value={form.crystallization} onChange={(event) => update('crystallization', event.target.value)}>
                {['Annual', 'Quarterly', 'Monthly'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="fp-field">
              <label htmlFor="settings-lockup">Lock-up</label>
              <input id="settings-lockup" className="at-input" value={form.lockup} onChange={(event) => update('lockup', event.target.value)} />
            </div>
            <div className="fp-field">
              <label htmlFor="settings-notice">Notice period</label>
              <input id="settings-notice" className="at-input" value={form.noticePeriod} onChange={(event) => update('noticePeriod', event.target.value)} />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[var(--at-line-soft)] bg-[var(--at-soft)] p-3">
            <div>
              <div className="text-[10px] font-semibold text-[var(--at-ink)]">High-water mark</div>
              <div className="text-[8.5px] text-[var(--at-mut)]">Demo configuration only</div>
            </div>
            <button type="button" className={`fp-switch ${form.highWaterMark ? 'is-on' : ''}`} aria-label="Toggle high-water mark" aria-pressed={form.highWaterMark} onClick={() => update('highWaterMark', !form.highWaterMark)} />
          </div>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Notifications" sub="Demo preferences for the operating desk.">
          <div className="grid gap-0">
            {[
              ['navStrike', 'NAV strike', 'When the monthly NAV is marked.'],
              ['riskBreach', 'Risk breach', 'When a limit reaches its watch threshold.'],
              ['investorDocs', 'Investor documents', 'When a subscription pack changes state.'],
              ['complianceDue', 'Compliance due date', 'When a calendar item is close.'],
              ['capitalCalls', 'Capital calls', 'When a call is issued or funded.'],
              ['weeklyDigest', 'Weekly digest', 'A Monday summary of the desk.'],
            ].map(([key, title, sub]) => (
              <div key={key} className="fp-check-row">
                <div className="fp-check-copy"><strong>{title}</strong><span>{sub}</span></div>
                <button type="button" className={`fp-switch ${notifications[key] ? 'is-on' : ''}`} aria-label={`Toggle ${title}`} aria-pressed={Boolean(notifications[key])} onClick={() => onToggleNotification(key)} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Integrations" sub="Honest connection status.">
          <div className="fp-list">
            {INTEGRATIONS.map((integration) => (
              <div key={integration.id} className="fp-list-row">
                <span className="fp-list-icon"><ExternalLink className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{integration.name}</div><div className="fp-list-sub">{integration.detail}</div></div>
                <div className="fp-list-meta"><StatusChip>{integration.status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Legal record" sub="The facts the interface must never blur." className="mt-3">
        <div className="grid gap-0 sm:grid-cols-2">
          {[
            ['Legal name', FUND_PROFILE.legalName],
            ['Status', FUND_PROFILE.status],
            ['Fund vehicle', FUND_PROFILE.vehicle],
            ['Domicile', FUND_PROFILE.domicile],
            ['Inception', FUND_PROFILE.inception],
            ['Administrator', FUND_PROFILE.administrator],
            ['Auditor', FUND_PROFILE.auditor],
            ['Prime broker', FUND_PROFILE.primeBroker],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 border-b border-[var(--at-line-soft)] py-2 sm:odd:pr-4 sm:even:pl-4">
              <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{label}</span>
              <span className="text-right text-[10px] font-semibold text-[var(--at-ink-2)]">{value}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <AtButton variant="outline" icon={Download} onClick={exportWorkspace}>Export workspace</AtButton>
          <AtButton variant="quiet" icon={ArrowUpRight} to="/hedge-funds">Open public page</AtButton>
        </div>
        <p className="mt-3 text-[8.5px] leading-relaxed text-[var(--at-mut)]">
          TradingBible Capital is proposed. It has no fund vehicle, outside capital, AUM, audited track record or investor offering. This portal is a product demonstration, not a solicitation.
        </p>
      </Panel>
    </>
  );
}
