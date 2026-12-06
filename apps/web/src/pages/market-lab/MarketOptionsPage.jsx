import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Minus, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, Pill, SearchInput, Segmented, Select, SourceLine, StatTile, Td, Th, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import {
  blackScholes, fmtCompact, fmtNum, fmtPrice, payoffAtExpiry,
} from '@/lib/marketLab';

const DEFAULT_SYMBOL = 'AAPL';
const WINDOWS = [
  { id: '10', label: 'ATM ±10' },
  { id: '20', label: 'ATM ±20' },
  { id: 'all', label: 'All strikes' },
];

function legId(leg) {
  return `${leg.type}:${leg.strike}:${leg.side}`;
}

function netPremium(legs) {
  return legs.reduce((total, leg) => total + (leg.side === 'sell' ? 1 : -1) * leg.quantity * leg.premium * 100, 0);
}

export default function MarketOptionsPage() {
  const [symbol, setSymbol] = useState(DEFAULT_SYMBOL);
  const [draft, setDraft] = useState(DEFAULT_SYMBOL);
  const [payload, setPayload] = useState({ rows: [], expirations: [] });
  const [expiry, setExpiry] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [windowMode, setWindowMode] = useState('10');
  const [legs, setLegs] = useState([]);
  const [legSide, setLegSide] = useState('buy');
  const [strikeQuery, setStrikeQuery] = useState('');

  const load = useCallback(async (nextSymbol) => {
    setLoading(true);
    setError('');
    setLegs([]);
    try {
      const res = await apiServerClient.fetch(`/options?symbol=${encodeURIComponent(nextSymbol)}`);
      const json = await res.json();
      setPayload({
        rows: Array.isArray(json.rows) ? json.rows : [],
        expirations: Array.isArray(json.expirations) ? json.expirations : [],
        underlyingPrice: json.underlyingPrice,
        lastTrade: json.lastTrade,
        source: json.source || '',
        delayed: json.delayed !== false,
        available: json.available !== false,
        reason: json.reason || '',
      });
      setExpiry(json.expirations?.[0]?.label || '');
      if (json.available === false) setError(json.reason || 'Options chain unavailable.');
    } catch (err) {
      setPayload({ rows: [], expirations: [] });
      setError(String(err?.message || 'Could not reach the options chain.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(DEFAULT_SYMBOL); }, [load]);

  const submitSymbol = (event) => {
    event.preventDefault();
    const next = draft.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, '').slice(0, 12);
    if (!next) return;
    setSymbol(next);
    load(next);
  };

  const chain = useMemo(() => (payload.rows || []).filter((row) => row.expiry === expiry), [payload.rows, expiry]);
  const strikes = useMemo(() => [...new Set(chain.map((row) => row.strike))].sort((a, b) => a - b), [chain]);
  const underlying = Number(payload.underlyingPrice);
  const atm = useMemo(() => {
    if (!strikes.length || !Number.isFinite(underlying)) return null;
    return strikes.reduce((best, strike) => Math.abs(strike - underlying) < Math.abs(best - underlying) ? strike : best, strikes[0]);
  }, [strikes, underlying]);

  const visibleChain = useMemo(() => {
    let rows = chain;
    if (strikeQuery.trim()) rows = rows.filter((row) => String(row.strike).includes(strikeQuery.trim()));
    if (windowMode !== 'all' && atm != null) {
      const atmIndex = strikes.indexOf(atm);
      const size = Number(windowMode);
      const low = strikes[Math.max(0, atmIndex - size)];
      const high = strikes[Math.min(strikes.length - 1, atmIndex + size)];
      rows = rows.filter((row) => row.strike >= low && row.strike <= high);
    }
    return rows.sort((a, b) => a.strike - b.strike);
  }, [chain, strikeQuery, windowMode, strikes, atm]);

  const selectedExpiry = payload.expirations.find((item) => item.label === expiry);
  const days = selectedExpiry?.days ?? chain[0]?.days ?? 30;
  const ivs = chain.flatMap((row) => [row.call?.iv, row.put?.iv]).filter((v) => Number(v) > 0);
  const medianIv = ivs.length ? [...ivs].sort((a, b) => a - b)[Math.floor(ivs.length / 2)] : null;
  const atmRow = chain.find((row) => row.strike === atm) || null;

  const addLeg = (row, type, side) => {
    const sideData = row[type];
    const premium = sideData?.mid ?? sideData?.last;
    if (!(premium > 0)) return;
    const candidate = {
      id: legId({ type, strike: row.strike, side }),
      type,
      side,
      strike: row.strike,
      premium,
      quantity: 1,
      iv: sideData?.iv,
      expiry,
      days,
    };
    setLegs((prev) => {
      const existing = prev.find((leg) => leg.id === candidate.id);
      if (existing) return prev.map((leg) => leg.id === candidate.id ? { ...leg, quantity: leg.quantity + 1 } : leg);
      return [...prev, candidate];
    });
  };

  const removeLeg = (id) => setLegs((prev) => prev.filter((leg) => leg.id !== id));
  const changeQty = (id, quantity) => setLegs((prev) => prev.map((leg) => leg.id === id ? { ...leg, quantity: Math.max(1, Number(quantity) || 1) } : leg));

  const payoff = useMemo(() => {
    if (!legs.length || !Number.isFinite(underlying)) return [];
    const low = Math.max(0.01, underlying * 0.55);
    const high = underlying * 1.45;
    const step = (high - low) / 80;
    return Array.from({ length: 81 }, (_, i) => {
      const spot = low + i * step;
      return { spot: Number(spot.toFixed(2)), pnl: Number(payoffAtExpiry(legs, spot).toFixed(2)) };
    });
  }, [legs, underlying]);

  const breakevens = useMemo(() => {
    const points = [];
    for (let i = 1; i < payoff.length; i += 1) {
      const a = payoff[i - 1];
      const b = payoff[i];
      if ((a.pnl <= 0 && b.pnl >= 0) || (a.pnl >= 0 && b.pnl <= 0)) {
        const ratio = Math.abs(a.pnl) / (Math.abs(a.pnl) + Math.abs(b.pnl) || 1);
        points.push(a.spot + (b.spot - a.spot) * ratio);
      }
    }
    return points;
  }, [payoff]);

  const maxProfit = payoff.length ? Math.max(...payoff.map((p) => p.pnl)) : null;
  const maxLoss = payoff.length ? Math.min(...payoff.map((p) => p.pnl)) : null;
  const theoretical = useMemo(() => {
    if (!legs.length || !Number.isFinite(underlying)) return null;
    return legs.reduce((sum, leg) => {
      const vol = leg.iv || medianIv || 0.3;
      const value = blackScholes(leg.type, underlying, leg.strike, Math.max(days, 1) / 365, 0.04, vol);
      return sum + (leg.side === 'sell' ? 1 : -1) * leg.quantity * value * 100;
    }, 0);
  }, [legs, underlying, days, medianIv]);

  return (
    <MarketLabShell
      title="Options"
      description="A delayed US options chain with implied volatility, Black-Scholes Greeks and a multi-leg payoff lab. Data comes from Nasdaq's public delayed option-chain feed."
      status={symbol ? `${symbol} · ${expiry || 'loading'}` : undefined}
      actions={
        <button onClick={() => load(symbol)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatTile label="Underlying" value={Number.isFinite(underlying) ? `$${fmtPrice(underlying)}` : '—'} sub={payload.lastTrade || 'Nasdaq delayed'} tone="gold" />
          <StatTile label="Expiry" value={expiry || '—'} sub={`${days} calendar days`} />
          <StatTile label="ATM strike" value={atm != null ? `$${fmtPrice(atm)}` : '—'} sub={`${chain.length} contracts`} tone="gold" />
          <StatTile label="Median IV" value={medianIv != null ? `${(medianIv * 100).toFixed(1)}%` : '—'} sub="chain-wide, selected expiry" />
          <StatTile label="Legs" value={String(legs.length)} sub={legs.length ? `${netPremium(legs) >= 0 ? 'net credit' : 'net debit'} $${fmtNum(Math.abs(netPremium(legs)), 2)}` : 'add from chain'} tone="gold" />
        </div>

        {atmRow && (
          <Panel
            title="ATM Greeks"
            sub={`$${fmtPrice(atmRow.strike)} strike · solved from mid IV · ${days} days to expiry · r = 4%`}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
              {[
                ['Call Δ', atmRow.call?.greeks?.delta],
                ['Call Γ', atmRow.call?.greeks?.gamma],
                ['Call Θ', atmRow.call?.greeks?.theta],
                ['Call ν', atmRow.call?.greeks?.vega],
                ['Put Δ', atmRow.put?.greeks?.delta],
                ['Put Γ', atmRow.put?.greeks?.gamma],
                ['Put Θ', atmRow.put?.greeks?.theta],
                ['Put ν', atmRow.put?.greeks?.vega],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-2.5">
                  <div className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">{label}</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-[var(--ex-text)]">{fmtNum(value, 4)}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-[var(--ex-muted)]">
              Δ per 1.00 move, Γ per 1.00 move, Θ per contract per day, ν per 1 volatility point. Model outputs, not exchange-reported Greeks.
            </p>
          </Panel>
        )}

        <Panel padded={false}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
            <form onSubmit={submitSymbol} className="flex flex-wrap items-end gap-2">
              <label className="grid gap-1 text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">
                Underlying
                <div className="flex gap-1.5">
                  <input value={draft} onChange={(event) => setDraft(event.target.value.toUpperCase())} className="min-h-[34px] w-28 rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2.5 font-mono text-xs font-semibold text-[var(--ex-text)] outline-none focus:border-[var(--ex-accent)]/60" />
                  <button type="submit" className="rounded-lg bg-[var(--ex-accent)] px-3 text-[10px] font-bold text-[var(--ex-accent-ink)]">Load</button>
                </div>
              </label>
              <label className="grid gap-1 text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">
                Expiry
                <Select value={expiry} onChange={setExpiry} ariaLabel="Expiry" options={payload.expirations.map((item) => ({ id: item.label, label: item.label }))} className="min-w-[160px]" />
              </label>
              <SearchInput value={strikeQuery} onChange={setStrikeQuery} placeholder="Strike filter…" />
              <Select value={windowMode} onChange={setWindowMode} ariaLabel="Strike window" options={WINDOWS} />
              <label className="grid gap-1 text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">
                Add as
                <Segmented
                  options={[{ id: 'buy', label: 'Buy' }, { id: 'sell', label: 'Sell' }]}
                  value={legSide}
                  onChange={setLegSide}
                  ariaLabel="Leg side"
                />
              </label>
            </form>
            <SourceLine source={payload.source} delayed={payload.delayed} count={chain.length} />
          </div>

          {loading ? <Loading label="Loading delayed options chain…" /> : error && !chain.length ? <div className="p-3.5"><Unavailable reason={error} onRetry={() => load(symbol)} /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[var(--ex-panel-2)]">
                    <Th align="center" className="border-r border-[var(--ex-line)]" colSpan={6}>Calls</Th>
                    <Th align="center" className="bg-[var(--ex-panel-3)]">Strike</Th>
                    <Th align="center" colSpan={6}>Puts</Th>
                  </tr>
                  <tr className="bg-[var(--ex-panel-2)]">
                    <Th>Add</Th><Th align="right">Bid</Th><Th align="right">Ask</Th><Th align="right">Mid</Th><Th align="right">IV</Th><Th align="right">OI</Th>
                    <Th align="center" className="bg-[var(--ex-panel-3)]"> </Th>
                    <Th align="right">Bid</Th><Th align="right">Ask</Th><Th align="right">Mid</Th><Th align="right">IV</Th><Th align="right">OI</Th><Th>Add</Th>
                  </tr>
                </thead>
                <tbody>
                  {visibleChain.map((row) => (
                    <tr key={`${row.expiry}:${row.strike}`} className={`border-t border-[var(--ex-line)]/70 hover:bg-[var(--ex-panel-2)]/50 ${row.strike === atm ? 'bg-[var(--ex-accent)]/5' : ''}`}>
                      <Td align="center"><button onClick={() => addLeg(row, 'call', legSide)} className={`grid h-6 w-6 place-items-center rounded border ${legSide === 'buy' ? 'border-[var(--ex-up)]/30 text-[var(--ex-up)]' : 'border-[var(--ex-down)]/30 text-[var(--ex-down)]'}`} aria-label={`${legSide} ${row.strike} call`}>{legSide === 'buy' ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}</button></Td>
                      <Td align="right" className="font-mono">{fmtPrice(row.call?.bid)}</Td>
                      <Td align="right" className="font-mono">{fmtPrice(row.call?.ask)}</Td>
                      <Td align="right" className="font-mono text-[var(--ex-text)]">{fmtPrice(row.call?.mid)}</Td>
                      <Td align="right" className="font-mono text-[var(--ex-info)]">{row.call?.iv != null ? `${(row.call.iv * 100).toFixed(1)}%` : '—'}</Td>
                      <Td align="right" className="font-mono">{fmtCompact(row.call?.openInterest)}</Td>
                      <Td align="center" className="bg-[var(--ex-panel-3)]/60 font-mono font-bold text-[var(--ex-text)]">${fmtPrice(row.strike)}</Td>
                      <Td align="right" className="font-mono">{fmtPrice(row.put?.bid)}</Td>
                      <Td align="right" className="font-mono">{fmtPrice(row.put?.ask)}</Td>
                      <Td align="right" className="font-mono text-[var(--ex-text)]">{fmtPrice(row.put?.mid)}</Td>
                      <Td align="right" className="font-mono text-[var(--ex-info)]">{row.put?.iv != null ? `${(row.put.iv * 100).toFixed(1)}%` : '—'}</Td>
                      <Td align="right" className="font-mono">{fmtCompact(row.put?.openInterest)}</Td>
                      <Td align="center"><button onClick={() => addLeg(row, 'put', legSide)} className={`grid h-6 w-6 place-items-center rounded border ${legSide === 'buy' ? 'border-[var(--ex-down)]/30 text-[var(--ex-down)]' : 'border-[var(--ex-up)]/30 text-[var(--ex-up)]'}`} aria-label={`${legSide} ${row.strike} put`}>{legSide === 'buy' ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}</button></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visibleChain.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No contracts match this expiry/window.</div>}
            </div>
          )}
        </Panel>

        <div className="grid gap-3 xl:grid-cols-[1fr_400px]">
          <Panel
            title="Payoff at expiry"
            sub={legs.length ? `${legs.length} leg${legs.length > 1 ? 's' : ''} · ${days} days · per 1 contract` : 'Add legs from the chain above'}
            actions={legs.length ? <button onClick={() => setLegs([])} className="inline-flex items-center gap-1 rounded-lg border border-[var(--ex-line)] px-2 py-1 text-[10px] font-semibold text-[var(--ex-text-2)]"><Trash2 className="h-3 w-3" /> Clear</button> : null}
            padded={false}
          >
            {legs.length ? (
              <>
                <div className="grid gap-2 border-b border-[var(--ex-line)] px-3.5 py-3 sm:grid-cols-4">
                  <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Net debit / credit</div><div className={`mt-1 font-mono text-sm font-semibold ${netPremium(legs) >= 0 ? 'text-[var(--ex-up)]' : 'text-[var(--ex-down)]'}`}>{netPremium(legs) >= 0 ? '+' : '−'}${fmtNum(Math.abs(netPremium(legs)), 2)}</div></div>
                  <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Max profit in range</div><div className="mt-1 font-mono text-sm font-semibold text-[var(--ex-up)]">{maxProfit != null ? `$${fmtNum(maxProfit, 2)}` : '—'}</div></div>
                  <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Max risk in range</div><div className="mt-1 font-mono text-sm font-semibold text-[var(--ex-down)]">{maxLoss != null ? `$${fmtNum(Math.abs(maxLoss), 2)}` : '—'}</div></div>
                  <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Breakevens</div><div className="mt-1 font-mono text-sm font-semibold text-[var(--ex-text)]">{breakevens.length ? breakevens.map((b) => `$${fmtPrice(b)}`).join(' / ') : '—'}</div></div>
                </div>
                <div className="h-[300px] p-3.5">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={payoff} margin={{ top: 8, right: 18, left: 0, bottom: 4 }}>
                      <defs>
                        <linearGradient id="payoffFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0ecb81" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#0ecb81" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--ex-line)" strokeDasharray="2 4" vertical={false} />
                      <XAxis dataKey="spot" tickFormatter={(v) => `$${Number(v).toFixed(0)}`} stroke="var(--ex-muted)" tick={{ fontSize: 9, fill: 'var(--ex-muted)' }} minTickGap={28} />
                      <YAxis tickFormatter={(v) => `$${Number(v).toFixed(0)}`} stroke="var(--ex-muted)" tick={{ fontSize: 9, fill: 'var(--ex-muted)' }} width={52} />
                      <ReferenceLine y={0} stroke="var(--ex-faint)" strokeDasharray="3 3" />
                      <ReferenceLine x={Number(underlying.toFixed(2))} stroke="var(--ex-accent)" strokeDasharray="4 4" label={{ value: 'Spot', fill: 'var(--ex-accent)', fontSize: 9 }} />
                      <Tooltip
                        contentStyle={{ background: 'var(--ex-panel)', border: '1px solid var(--ex-line)', borderRadius: 8, fontSize: 10, color: 'var(--ex-text)' }}
                        labelStyle={{ color: 'var(--ex-text)' }}
                        itemStyle={{ color: 'var(--ex-text-2)' }}
                        formatter={(value) => [`$${Number(value).toFixed(2)}`, 'P&L']}
                        labelFormatter={(value) => `Spot $${Number(value).toFixed(2)}`}
                      />
                      <Area type="monotone" dataKey="pnl" stroke="var(--ex-up)" strokeWidth={2} fill="url(#payoffFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="grid place-items-center px-4 py-14 text-center">
                <div>
                  <Pill tone="gold">No legs</Pill>
                  <p className="mt-2 text-sm font-semibold text-[var(--ex-text)]">Build a strategy from the chain</p>
                  <p className="mt-1 max-w-md text-xs text-[var(--ex-muted)]">Click a plus beside any call or put. Each click adds one contract at the mid price. The payoff chart updates immediately.</p>
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Strategy legs" sub={theoretical != null ? `Theoretical value now $${fmtNum(theoretical, 2)}` : 'Premiums use bid/ask mid'} padded={false}>
            <div className="max-h-[360px] overflow-y-auto">
              {legs.map((leg) => (
                <div key={leg.id} className="flex items-center gap-2 border-b border-[var(--ex-line)]/70 px-3 py-2.5 last:border-0">
                  <Pill tone={leg.type === 'call' ? 'up' : 'down'}>{leg.type}</Pill>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11px] font-semibold text-[var(--ex-text)]">${fmtPrice(leg.strike)} · {leg.side}</div>
                    <div className="text-[9px] text-[var(--ex-muted)]">Premium ${fmtNum(leg.premium, 2)} · IV {leg.iv != null ? `${(leg.iv * 100).toFixed(1)}%` : '—'}</div>
                  </div>
                  <input type="number" min="1" value={leg.quantity} onChange={(event) => changeQty(leg.id, event.target.value)} className="h-7 w-12 rounded border border-[var(--ex-line)] bg-[var(--ex-panel)] px-1.5 text-center font-mono text-[10px] text-[var(--ex-text)]" aria-label="Quantity" />
                  <button onClick={() => removeLeg(leg.id)} className="text-[var(--ex-faint)] hover:text-[var(--ex-down)]" aria-label="Remove leg"><X className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              {!legs.length && <p className="px-3 py-8 text-center text-xs text-[var(--ex-muted)]">No legs yet. Use the plus buttons in the chain.</p>}
            </div>
            <div className="border-t border-[var(--ex-line)] px-3 py-3 text-[10px] leading-relaxed text-[var(--ex-muted)]">
              Payoff uses intrinsic value at expiry and $100 multiplier. It ignores commissions, early exercise, dividends and American-exercise effects. Max profit/risk is measured across a ±45% spot range.
            </div>
          </Panel>
        </div>

        <Panel title="Data and model limits">
          <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-3">
            <p>The chain is delayed Nasdaq data. Prices shown are provider bid/ask/last, not a guarantee of execution.</p>
            <p>IV is solved from the mid price with a constant 4% risk-free rate and no dividend yield. Greeks are model outputs, not exchange values.</p>
            <p>This is an analysis tool. It does not route orders, model margin or approve an options account.</p>
          </div>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
