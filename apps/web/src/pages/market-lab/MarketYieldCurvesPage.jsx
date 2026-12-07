import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, Pill, Segmented, SourceLine, StatTile, Td, Th, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import { fmtDate, fmtNum } from '@/lib/marketLab';

const RANGES = [
  { id: '3m', label: '3M', days: 92 },
  { id: '6m', label: '6M', days: 183 },
  { id: '1y', label: '1Y', days: 366 },
  { id: 'all', label: 'All', days: 9999 },
];

const MATURITY_TICKS = [1, 3, 6, 12, 24, 60, 120, 240, 360];
const TICK_LABEL = { 1: '1M', 3: '3M', 6: '6M', 12: '1Y', 24: '2Y', 60: '5Y', 120: '10Y', 240: '20Y', 360: '30Y' };

function ChartTooltip({ active, payload, label, suffix = '%' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 py-2 text-[10px] text-[var(--ex-text)] shadow-xl">
      <div className="font-mono font-bold text-[var(--ex-accent)]">{payload[0]?.payload?.date || TICK_LABEL[label] || label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="mt-1 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
          <span className="text-[var(--ex-text-2)]">{entry.name}</span>
          <span className="ml-auto font-mono font-semibold">{Number(entry.value).toFixed(2)}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

export default function MarketYieldCurvesPage() {
  const [data, setData] = useState({ curve: [], previousCurve: [], history: [], spreads: {}, delayed: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState('1y');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiServerClient.fetch('/yield-curve');
      const json = await res.json();
      setData({
        curve: Array.isArray(json.curve) ? json.curve : [],
        previousCurve: Array.isArray(json.previousCurve) ? json.previousCurve : [],
        history: Array.isArray(json.history) ? json.history : [],
        spreads: json.spreads || {},
        source: json.source || '',
        delayed: json.delayed !== false,
        asOf: json.asOf || '',
        previousAsOf: json.previousAsOf || '',
        available: json.available !== false,
        reason: json.reason || '',
      });
      if (json.available === false) setError(json.reason || 'Treasury feed unavailable.');
    } catch (err) {
      setError(String(err?.message || 'Could not reach the Treasury feed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const previousByLabel = useMemo(() => Object.fromEntries((data.previousCurve || []).map((p) => [p.label, p.yield])), [data.previousCurve]);
  const history = useMemo(() => {
    const days = RANGES.find((r) => r.id === range)?.days || 366;
    const cutoff = Date.now() - days * 86400000;
    return (data.history || []).filter((row) => !row.date || Date.parse(row.date) >= cutoff);
  }, [data.history, range]);

  const latest = data.curve || [];
  const yieldOf = (label) => latest.find((p) => p.label === label)?.yield;
  const spread2s10s = data.spreads?.['2s10s'];
  const spread3m10y = data.spreads?.['3m10y'];
  const inverted = spread2s10s != null && spread2s10s < 0;

  return (
    <MarketLabShell
      title="Yield curves"
      description="The US Treasury daily par yield curve, the 2s10s and 3m10y spreads, and recent history. Public Treasury data, no key and no synthetic fills."
      status={data.asOf ? `Treasury · ${data.asOf}` : undefined}
      actions={
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatTile label="2Y yield" value={yieldOf('2 Yr') != null ? `${fmtNum(yieldOf('2 Yr'), 2)}%` : '—'} sub="US Treasury par" tone="gold" />
          <StatTile label="10Y yield" value={yieldOf('10 Yr') != null ? `${fmtNum(yieldOf('10 Yr'), 2)}%` : '—'} sub="benchmark tenor" tone="gold" />
          <StatTile label="30Y yield" value={yieldOf('30 Yr') != null ? `${fmtNum(yieldOf('30 Yr'), 2)}%` : '—'} sub="long bond" tone="gold" />
          <StatTile label="2s10s" value={spread2s10s != null ? `${spread2s10s >= 0 ? '+' : ''}${fmtNum(spread2s10s, 2)} pp` : '—'} sub={inverted ? 'inverted curve' : 'positive slope'} tone={inverted ? 'down' : 'up'} />
          <StatTile label="3m10y" value={spread3m10y != null ? `${spread3m10y >= 0 ? '+' : ''}${fmtNum(spread3m10y, 2)} pp` : '—'} sub="near-term vs long" tone={spread3m10y != null && spread3m10y < 0 ? 'down' : 'up'} />
        </div>

        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ex-line)] px-3.5 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ex-text)]">Latest par curve</h2>
              <p className="mt-0.5 text-[11px] text-[var(--ex-muted)]">Yield on the vertical axis; maturity in months on a log-like visual scale.</p>
            </div>
            <SourceLine source={data.source} delayed={data.delayed !== false} asOf={data.asOf} count={latest.length} />
          </div>
          {loading ? <Loading label="Loading Treasury curve…" /> : error && !latest.length ? <div className="p-3.5"><Unavailable reason={error} onRetry={load} /></div> : (
            <div className="h-[330px] p-3.5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latest} margin={{ top: 8, right: 20, left: -10, bottom: 4 }}>
                  <CartesianGrid stroke="var(--ex-line)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="months" type="number" domain={[0, 360]} ticks={MATURITY_TICKS} tickFormatter={(m) => TICK_LABEL[m] || m} stroke="var(--ex-muted)" tick={{ fontSize: 10, fill: 'var(--ex-muted)' }} />
                  <YAxis domain={['auto', 'auto']} tickFormatter={(v) => `${v}%`} stroke="var(--ex-muted)" tick={{ fontSize: 10, fill: 'var(--ex-muted)' }} width={46} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line type="monotone" dataKey="yield" name="Yield" stroke="var(--ex-accent)" strokeWidth={2.5} dot={{ r: 2.5, fill: 'var(--ex-accent)' }} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <div className="grid gap-3 xl:grid-cols-[1fr_380px]">
          <Panel
            padded={false}
            title="Spread history"
            sub="2s10s and 3m10y, in percentage points"
            actions={<Segmented options={RANGES.map((r) => ({ id: r.id, label: r.label }))} value={range} onChange={setRange} ariaLabel="History range" />}
          >
            <div className="h-[300px] p-3.5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 8, right: 16, left: -14, bottom: 4 }}>
                  <CartesianGrid stroke="var(--ex-line)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d) => fmtDate(d, { year: '2-digit' })} stroke="var(--ex-muted)" tick={{ fontSize: 9, fill: 'var(--ex-muted)' }} minTickGap={28} />
                  <YAxis tickFormatter={(v) => `${v}`} stroke="var(--ex-muted)" tick={{ fontSize: 10, fill: 'var(--ex-muted)' }} width={40} />
                  <ReferenceLine y={0} stroke="var(--ex-faint)" strokeDasharray="3 3" />
                  <Tooltip content={<ChartTooltip suffix=" pp" />} />
                  <Line type="monotone" dataKey="spread2s10s" name="2s10s" stroke="var(--ex-accent)" strokeWidth={2} dot={false} connectNulls />
                  <Line type="monotone" dataKey="spread3m10y" name="3m10y" stroke="var(--ex-info)" strokeWidth={1.5} dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--ex-line)] px-3.5 py-2.5 text-[10px] text-[var(--ex-muted)]">
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[var(--ex-accent)]" /> 2s10s</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[var(--ex-info)]" /> 3m10y</span>
              <span className="ml-auto">Lower is flatter; below zero is inversion.</span>
            </div>
          </Panel>

          <Panel title="Tenor detail" sub={`Latest ${data.asOf || ''} · prior ${data.previousAsOf || ''}`} padded={false}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-[var(--ex-panel-2)]"><tr><Th>Tenor</Th><Th align="right">Latest</Th><Th align="right">Prior</Th><Th align="right">Δ bps</Th></tr></thead>
                <tbody>
                  {latest.map((point) => {
                    const prior = previousByLabel[point.label];
                    const delta = prior != null ? (point.yield - prior) * 100 : null;
                    return (
                      <tr key={point.label} className="border-t border-[var(--ex-line)]/70">
                        <Td className="font-mono font-semibold text-[var(--ex-text)]">{point.label}</Td>
                        <Td align="right" className="font-mono">{fmtNum(point.yield, 2)}%</Td>
                        <Td align="right" className="font-mono text-[var(--ex-muted)]">{prior != null ? `${fmtNum(prior, 2)}%` : '—'}</Td>
                        <Td align="right" className={`font-mono ${delta > 0 ? 'text-[var(--ex-down)]' : delta < 0 ? 'text-[var(--ex-up)]' : ''}`}>{delta != null ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}` : '—'}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!latest.length && <p className="px-3 py-8 text-center text-xs text-[var(--ex-muted)]">No curve rows.</p>}
            </div>
          </Panel>
        </div>

        <Panel title="Interpretation limits">
          <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-2">
            <p>The Treasury par yield curve is not a zero-coupon curve and does not include credit spreads. Bond ETF prices in the screener are separate instruments.</p>
            <p>A 2s10s inversion is a market-observed spread, not a recession forecast. The page shows the data and leaves the thesis to you.</p>
          </div>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
