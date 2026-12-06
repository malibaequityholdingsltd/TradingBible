import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame, RefreshCw, X } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import { Panel, Pill, SourceLine } from '@/components/market-lab/MarketLabUI';
import MarketTreemap from '@/components/market-lab/MarketTreemap';
import { useHeatmap } from '@/hooks/useHeatmap';
import { fmtCompact, fmtPct, fmtPrice } from '@/lib/marketLab';

const TYPES = [
  { id: 'stock', label: 'Stocks' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'etf', label: 'ETFs' },
  { id: 'forex', label: 'Forex' },
  { id: 'commodity', label: 'Commodities' },
  { id: 'sector', label: 'Sectors' },
  { id: 'all', label: 'All markets' },
];
const PERIODS = ['1h', '4h', '1d', '1w', '1M', '1Y'];
const TYPE_LABEL = new Map(TYPES.map((type) => [type.id, type.label]));

export default function MarketHeatmapsPage() {
  const [type, setType] = useState('stock');
  const [period, setPeriod] = useState('1d');
  const [selected, setSelected] = useState(null);
  const { cells, status, retry, source, delayed } = useHeatmap(type, period, 20000);

  const movers = useMemo(() => {
    const rows = [...(cells || [])].filter((cell) => Number.isFinite(Number(cell.changePercent)));
    const sorted = rows.sort((a, b) => Number(b.changePercent) - Number(a.changePercent));
    return {
      gainer: sorted[0] || null,
      loser: sorted[sorted.length - 1] || null,
      active: [...rows].sort((a, b) => (b.quoteVolume || b.volume || 0) - (a.quoteVolume || a.volume || 0))[0] || null,
    };
  }, [cells]);

  return (
    <MarketLabShell
      title="Heatmaps"
      description="A weighted market map across stocks, ETFs, crypto, forex, commodities and sector proxies. Rectangle size tracks the available size metric; colour and label show the selected period return."
      status={`${TYPE_LABEL.get(type) || type} · ${period}`}
    >
      <div className="grid gap-3">
        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setType(item.id); setSelected(null); }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    type === item.id
                      ? 'bg-[var(--ex-accent)]/18 text-[var(--ex-accent)]'
                      : 'border border-[var(--ex-line)] text-[var(--ex-muted)] hover:text-[var(--ex-text)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex overflow-hidden rounded-lg border border-[var(--ex-line)]">
                {PERIODS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPeriod(item)}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      period === item
                        ? 'bg-[var(--ex-accent)]/20 text-[var(--ex-accent)]'
                        : 'text-[var(--ex-muted)] hover:text-[var(--ex-text)]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button type="button" onClick={retry} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)] hover:text-[var(--ex-text)]" aria-label="Refresh heatmap">
                <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="h-[clamp(520px,calc(100dvh-21rem),900px)] p-2.5">
            <MarketTreemap
              cells={cells}
              type={type}
              period={period}
              status={status}
              onRetry={retry}
              onSelect={setSelected}
              selected={selected}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--ex-line)] px-3.5 py-2.5 text-[10px] text-[var(--ex-muted)]">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[hsl(147_58%_28%)]" /> Positive</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[hsl(356_62%_28%)]" /> Negative</span>
            <span>Darker = larger move · rectangle size = available volume / market-cap weight</span>
            <span className="ml-auto"><SourceLine source={source} delayed={delayed || status === 'error'} count={cells.length} loading={status === 'loading'} /></span>
          </div>
        </Panel>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Top gainer', row: movers.gainer, tone: 'up' },
            { label: 'Top loser', row: movers.loser, tone: 'down' },
            { label: 'Most active', row: movers.active, tone: 'gold' },
          ].map(({ label, row, tone }) => (
            <Panel key={label} className="!p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ex-muted)]">{label}</span>
                <Flame className={`h-3.5 w-3.5 ${tone === 'up' ? 'text-[var(--ex-up)]' : tone === 'down' ? 'text-[var(--ex-down)]' : 'text-[var(--ex-accent)]'}`} />
              </div>
              {row ? (
                <button type="button" onClick={() => setSelected(row)} className="mt-1.5 flex w-full items-baseline justify-between gap-2 text-left">
                  <span className="truncate font-mono text-sm font-bold text-[var(--ex-text)]">{row.symbol.replace('USD', '')}</span>
                  <Pill tone={tone === 'gold' ? 'gold' : tone}>{fmtPct(row.changePercent)}</Pill>
                </button>
              ) : <p className="mt-2 text-xs text-[var(--ex-muted)]">No rows.</p>}
            </Panel>
          ))}
        </div>

        {selected && (
          <Panel
            title={`${selected.name || selected.symbol} (${selected.symbol})`}
            sub={`${period} view · ${selected.market || type}`}
            actions={
              <>
                <Pill tone={Number(selected.changePercent) >= 0 ? 'up' : 'down'}>{fmtPct(selected.changePercent)}</Pill>
                <Link
                  to={`/app/terminal?symbol=${encodeURIComponent(selected.symbol)}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--ex-accent)] px-3 py-1.5 text-[11px] font-bold text-[var(--ex-accent-ink)]"
                >
                  Open chart <ArrowUpRight className="h-3 w-3" />
                </Link>
                <button onClick={() => setSelected(null)} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Close selection">
                  <X className="h-4 w-4" />
                </button>
              </>
            }
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Last</div><div className="mt-1 font-mono text-lg font-semibold text-[var(--ex-text)]">{fmtPrice(selected.price)}</div></div>
              <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Change</div><div className="mt-1"><Pill tone={Number(selected.changePercent) >= 0 ? 'up' : 'down'}>{fmtPct(selected.changePercent)}</Pill></div></div>
              <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Volume</div><div className="mt-1 font-mono text-lg font-semibold text-[var(--ex-text)]">{fmtCompact(selected.volume)}</div></div>
              <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Size</div><div className="mt-1 font-mono text-lg font-semibold text-[var(--ex-text)]">{fmtCompact(selected.marketCap || selected.quoteVolume || selected.volume)}</div></div>
            </div>
          </Panel>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <Panel title="How to read it">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              Each rectangle is one instrument. Size is the available quote volume or market-cap weight;
              colour is the period return. Sector groups keep the map readable without inventing a live market cap where the provider does not return one.
            </p>
          </Panel>
          <Panel title="Coverage">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              Stocks, crypto, FX, commodities, sector proxies and ETFs. This is a reference map, not the complete
              listed universe — the screener keeps the deeper row set and the same source labels.
            </p>
          </Panel>
          <Panel title="Data honesty">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              A failed upstream feed is shown as a labelled error, never replaced with a synthetic colour.
              Delayed and keyless feeds remain labelled on the board and in the source line.
            </p>
          </Panel>
        </div>
      </div>
    </MarketLabShell>
  );
}
