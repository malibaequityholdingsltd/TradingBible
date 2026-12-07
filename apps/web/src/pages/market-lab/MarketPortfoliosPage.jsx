import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Plus, Trash2, Wallet } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Change, Loading, Panel, Pill, Select, SourceLine, StatTile, Td, Th,
} from '@/components/market-lab/MarketLabUI';
import { useQuotes } from '@/hooks/useQuotes';
import { ALL_SYMBOLS } from '@/lib/symbols';
import {
  buildPortfolio, downloadCsv, fmtCompact, fmtNum, fmtPrice, loadLocal,
  portfolioTotals, saveLocal, todayIso,
} from '@/lib/marketLab';

const STORAGE = 'tb_marketlab_portfolio_v1';
const EMPTY_FORM = { date: todayIso(), symbol: '', side: 'buy', quantity: '', price: '', fees: '', note: '' };

function normaliseSymbol(raw) {
  const symbol = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!symbol) return '';
  if (ALL_SYMBOLS.some((item) => item.symbol === symbol)) return symbol;
  if (ALL_SYMBOLS.some((item) => item.symbol === `${symbol}USD`)) return `${symbol}USD`;
  return symbol;
}

function assetName(symbol) {
  return ALL_SYMBOLS.find((item) => item.symbol === symbol)?.name || symbol;
}

export default function MarketPortfoliosPage() {
  const [transactions, setTransactions] = useState(() => loadLocal(STORAGE, []));
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const persist = (next) => {
    setTransactions(next);
    saveLocal(STORAGE, next);
  };

  const positionSymbols = useMemo(() => {
    return [...new Set(transactions.map((tx) => normaliseSymbol(tx.symbol)).filter(Boolean))];
  }, [transactions]);
  const { quotes, status, refresh } = useQuotes(positionSymbols, { refreshMs: 30_000 });

  const positions = useMemo(() => buildPortfolio(transactions, quotes), [transactions, quotes]);
  const totals = useMemo(() => portfolioTotals(positions), [positions]);
  const active = positions.filter((p) => p.quantity !== 0);
  const maxWeight = Math.max(...active.map((p) => Math.abs(p.marketValue || 0)), 1);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    const symbol = normaliseSymbol(form.symbol);
    const quantity = Number(form.quantity);
    const price = Number(form.price);
    if (!symbol) { setError('Enter an instrument symbol.'); return; }
    if (!(quantity > 0)) { setError('Quantity must be greater than zero.'); return; }
    if (!(price > 0)) { setError('Price must be greater than zero.'); return; }
    const held = buildPortfolio(transactions, {}).find((p) => p.symbol === symbol)?.quantity || 0;
    if (form.side === 'sell' && quantity > held + 1e-9) {
      setError(`You only hold ${fmtNum(held, 4)} ${symbol}. This ledger does not model short selling.`);
      return;
    }
    const tx = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: form.date || todayIso(),
      symbol,
      side: form.side,
      quantity,
      price,
      fees: Number(form.fees) || 0,
      note: form.note.trim(),
    };
    persist([...transactions, tx]);
    setForm({ ...EMPTY_FORM, date: form.date, symbol: '', price: '', quantity: '' });
    setMessage(`Added ${tx.side} ${fmtNum(tx.quantity, 4)} ${symbol}.`);
  };

  const remove = (id) => {
    persist(transactions.filter((tx) => tx.id !== id));
    setMessage('Transaction removed.');
  };

  const clearAll = () => {
    if (!window.confirm('Clear the entire browser-local portfolio ledger?')) return;
    persist([]);
    setMessage('Portfolio cleared.');
  };

  const exportPositions = () => downloadCsv('tradingbible-portfolio-positions.csv', positions.map((p) => ({
    symbol: p.symbol,
    name: assetName(p.symbol),
    quantity: p.quantity,
    average_cost: p.avgPrice,
    last: p.price,
    market_value: p.marketValue,
    unrealised: p.unrealised,
    realised: p.realised,
    total_pnl: p.totalPnl,
  })));

  return (
    <MarketLabShell
      title="Portfolios"
      description="Track holdings, average cost, market value and realised/unrealised P&L with a simple transaction ledger. Everything stays in this browser — there is no account, broker or server portfolio."
      status={`${transactions.length} local transactions`}
      actions={
        <button onClick={clearAll} disabled={!transactions.length} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] disabled:opacity-40">
          <Trash2 className="h-3.5 w-3.5" /> Clear
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatTile label="Market value" value={fmtPrice(totals.totalValue)} sub={`${fmtCompact(active.length)} open positions`} tone="gold" />
          <StatTile label="Cost basis" value={fmtPrice(totals.totalCost)} sub="open lots only" />
          <StatTile label="Unrealised" value={fmtPrice(totals.unrealised)} sub="mark-to-market" tone={totals.unrealised >= 0 ? 'up' : 'down'} />
          <StatTile label="Realised" value={fmtPrice(totals.realised)} sub="closed quantities" tone={totals.realised >= 0 ? 'up' : 'down'} />
          <StatTile label="Total return" value={`${totals.returnPercent >= 0 ? '+' : ''}${form ? totals.returnPercent.toFixed(2) : '0.00'}%`} sub={`${fmtPrice(totals.totalPnl)} P&L`} tone={totals.totalPnl >= 0 ? 'up' : 'down'} />
        </div>

        <div className="grid gap-3 xl:grid-cols-[360px_1fr]">
          <Panel title="Add transaction" sub="Browser-local ledger entry">
            <form onSubmit={submit} className="grid gap-2.5">
              <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                Instrument
                <input
                  list="marketlab-symbols"
                  value={form.symbol}
                  onChange={set('symbol')}
                  placeholder="AAPL, BTCUSD, EURUSD…"
                  className="min-h-[36px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2.5 font-mono text-xs uppercase text-[var(--ex-text)] outline-none placeholder:text-[var(--ex-faint)] focus:border-[var(--ex-accent)]/60"
                />
              </label>
              <datalist id="marketlab-symbols">
                {ALL_SYMBOLS.slice(0, 200).map((item) => <option key={item.symbol} value={item.symbol}>{item.name}</option>)}
              </datalist>
              <div className="grid grid-cols-2 gap-2">
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Side
                  <Select value={form.side} onChange={set('side')} ariaLabel="Side" options={[{ id: 'buy', label: 'Buy' }, { id: 'sell', label: 'Sell' }]} />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Date
                  <input type="date" value={form.date} onChange={set('date')} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2 text-xs text-[var(--ex-text)]" />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Quantity
                  <input type="number" min="0" step="any" value={form.quantity} onChange={set('quantity')} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 font-mono text-xs text-[var(--ex-text)]" />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Price
                  <input type="number" min="0" step="any" value={form.price} onChange={set('price')} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 font-mono text-xs text-[var(--ex-text)]" />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Fees
                  <input type="number" min="0" step="any" value={form.fees} onChange={set('fees')} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 font-mono text-xs text-[var(--ex-text)]" />
                </label>
                <label className="grid gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  Note
                  <input value={form.note} onChange={set('note')} placeholder="Optional" className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 text-xs text-[var(--ex-text)]" />
                </label>
              </div>
              {error && <div className="rounded-lg border border-[var(--ex-down)]/25 bg-[var(--ex-down)]/10 px-2.5 py-2 text-[11px] text-[var(--ex-down)]">{error}</div>}
              {message && <div className="rounded-lg border border-[var(--ex-up)]/25 bg-[var(--ex-up)]/10 px-2.5 py-2 text-[11px] text-[var(--ex-up)]">{message}</div>}
              <button type="submit" className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[var(--ex-accent)] px-3 text-xs font-bold text-[var(--ex-accent-ink)] hover:brightness-105">
                <Plus className="h-3.5 w-3.5" /> Add to ledger
              </button>
              <p className="text-[10px] leading-relaxed text-[var(--ex-muted)]">
                Quotes refresh every 30s from the same /quotes feed as the terminal. If a quote is unavailable, the position stays visible but is excluded from market value.
              </p>
            </form>
          </Panel>

          <div className="grid content-start gap-3">
            <Panel
              title="Open positions"
              sub={`${active.length} positions · ${status === 'live' ? 'quotes live' : status}`}
              actions={
                <>
                  <SourceLine
                    source={positionSymbols.length && status !== 'unavailable' && status !== 'error' ? 'quotes' : ''}
                    delayed={status !== 'live'}
                    count={active.length}
                    loading={status === 'loading'}
                  />
                  <button onClick={refresh} className="rounded-lg border border-[var(--ex-line)] px-2 py-1 text-[10px] font-semibold text-[var(--ex-text-2)]">Refresh</button>
                  <button onClick={exportPositions} disabled={!positions.length} className="inline-flex items-center gap-1 rounded-lg border border-[var(--ex-line)] px-2 py-1 text-[10px] font-semibold text-[var(--ex-text-2)] disabled:opacity-40"><Download className="h-3 w-3" /> CSV</button>
                </>
              }
              padded={false}
            >
              {status === 'loading' && positionSymbols.length > 0 ? <Loading label="Loading quotes…" /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse">
                    <thead className="bg-[var(--ex-panel-2)]">
                      <tr>
                        <Th>Symbol</Th><Th align="right">Qty</Th><Th align="right">Avg cost</Th><Th align="right">Last</Th><Th align="right">Change</Th><Th align="right">Value</Th><Th align="right">Unrealised</Th><Th align="right">Realised</Th><Th align="right">Open</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {active.map((position) => (
                        <tr key={position.symbol} className="border-t border-[var(--ex-line)]/70 hover:bg-[var(--ex-panel-2)]/60">
                          <Td><div className="font-mono font-semibold text-[var(--ex-text)]">{position.symbol}</div><div className="text-[9px] text-[var(--ex-muted)]">{assetName(position.symbol)}</div></Td>
                          <Td align="right" className="font-mono">{fmtNum(position.quantity, 4)}</Td>
                          <Td align="right" className="font-mono">{fmtPrice(position.avgPrice)}</Td>
                          <Td align="right" className="font-mono text-[var(--ex-text)]">{fmtPrice(position.price)}</Td>
                          <Td align="right"><Change value={position.changePercent} /></Td>
                          <Td align="right" className="font-mono">{fmtPrice(position.marketValue)}</Td>
                          <Td align="right" className={`font-mono ${Number(position.unrealised) >= 0 ? 'text-[var(--ex-up)]' : 'text-[var(--ex-down)]'}`}>{fmtPrice(position.unrealised)}</Td>
                          <Td align="right" className={`font-mono ${Number(position.realised) >= 0 ? 'text-[var(--ex-up)]' : 'text-[var(--ex-down)]'}`}>{fmtPrice(position.realised)}</Td>
                          <Td align="right"><Link to={`/app/terminal?symbol=${encodeURIComponent(position.symbol)}`} className="text-[10px] font-semibold text-[var(--ex-accent)] hover:underline">Chart</Link></Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!active.length && (
                    <div className="grid place-items-center px-4 py-14 text-center">
                      <div>
                        <Wallet className="mx-auto h-6 w-6 text-[var(--ex-muted)]" />
                        <p className="mt-2 text-sm font-semibold text-[var(--ex-text)]">No open positions</p>
                        <p className="mt-1 text-xs text-[var(--ex-muted)]">Add a buy transaction to build a local portfolio.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Panel>

            <div className="grid gap-3 md:grid-cols-2">
              <Panel title="Allocation" sub="Market value weight">
                {active.length ? (
                  <div className="grid gap-2">
                    {[...active].sort((a, b) => (b.marketValue || 0) - (a.marketValue || 0)).map((position) => {
                      const weight = totals.totalValue > 0 ? ((position.marketValue || 0) / totals.totalValue) * 100 : 0;
                      return (
                        <div key={position.symbol}>
                          <div className="flex items-center justify-between text-[10px]"><span className="font-mono font-semibold text-[var(--ex-text)]">{position.symbol}</span><span className="text-[var(--ex-muted)]">{weight.toFixed(1)}%</span></div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--ex-panel-2)]">
                            <div className="h-full rounded-full bg-[var(--ex-accent)]" style={{ width: `${Math.max(1, (Math.abs(position.marketValue || 0) / maxWeight) * 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : <p className="text-xs text-[var(--ex-muted)]">Allocation appears once positions have a market value.</p>}
              </Panel>

              <Panel title="Ledger" sub="Most recent first" padded={false}>
                <div className="max-h-[320px] overflow-y-auto">
                  {[...transactions].reverse().map((tx) => (
                    <div key={tx.id} className="flex items-start gap-2 border-b border-[var(--ex-line)]/70 px-3 py-2.5 last:border-0">
                      <Pill tone={tx.side === 'sell' ? 'down' : 'up'}>{tx.side}</Pill>
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[11px] font-semibold text-[var(--ex-text)]">{fmtNum(tx.quantity, 4)} {tx.symbol} @ {fmtPrice(tx.price)}</div>
                        <div className="text-[9px] text-[var(--ex-muted)]">{tx.date}{tx.fees ? ` · fees ${fmtPrice(tx.fees)}` : ''}{tx.note ? ` · ${tx.note}` : ''}</div>
                      </div>
                      <button onClick={() => remove(tx.id)} className="text-[var(--ex-faint)] hover:text-[var(--ex-down)]" aria-label="Delete transaction"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                  {!transactions.length && <p className="px-3 py-8 text-center text-xs text-[var(--ex-muted)]">No ledger entries yet.</p>}
                </div>
              </Panel>
            </div>
          </div>
        </div>

        <Panel title="Important limits">
          <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-3">
            <p>This is a planning ledger, not a brokerage account. It never places orders or connects to a custodian.</p>
            <p>Average cost uses buy fees in the cost basis and subtracts sell fees from realised P&L. It does not model taxes, FX conversion, dividends or corporate actions.</p>
            <p>Quotes are reference prices and can differ from executable prices. Browser storage can be cleared by the user or by browser policy — export CSV if it matters.</p>
          </div>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
