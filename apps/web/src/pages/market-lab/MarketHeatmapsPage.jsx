import React, { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import { Panel, Pill, SourceLine } from '@/components/market-lab/MarketLabUI';
import MarketHeatmap from '@/components/MarketHeatmap';
import { fmtCompact, fmtPct, fmtPrice } from '@/lib/marketLab';

export default function MarketHeatmapsPage() {
  const [type, setType] = useState('crypto');
  const [period, setPeriod] = useState('1d');
  const [selected, setSelected] = useState(null);

  return (
    <MarketLabShell
      title="Heatmaps"
      description="A visual map of where money is moving across crypto, forex, commodities, sectors and large-cap stocks. Bubble size and colour follow the selected period."
      status={`${type} · ${period}`}
    >
      <div className="grid gap-3">
        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ex-line)] px-3.5 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ex-text)]">Cross-asset heatmap</h2>
              <p className="mt-0.5 text-[11px] text-[var(--ex-muted)]">Click a bubble to inspect the instrument and open its chart.</p>
            </div>
            <SourceLine source="binance + yahoo" delayed={false} count={undefined} />
          </div>
          <div className="p-3.5">
            <MarketHeatmap
              type={type}
              setType={(next) => { setType(next); setSelected(null); }}
              period={period}
              setPeriod={setPeriod}
              onSelect={setSelected}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ex-line)] px-3.5 py-2.5 text-[10px] text-[var(--ex-muted)]">
            <Pill tone="gold">Drag to explore</Pill>
            <span>Crypto cells use Binance 24h stats. Other categories resolve through Yahoo with a period-over-period change.</span>
          </div>
        </Panel>

        {selected && (
          <Panel
            title={`${selected.name || selected.symbol} (${selected.symbol})`}
            sub={`${period} view · ${selected.market || type}`}
            actions={
              <>
                <Pill tone={Number(selected.changePercent) >= 0 ? 'up' : 'down'}>{fmtPct(selected.changePercent)}</Pill>
                <a
                  href={`/app/terminal?symbol=${encodeURIComponent(selected.symbol)}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--ex-accent)] px-3 py-1.5 text-[11px] font-bold text-[var(--ex-accent-ink)]"
                >
                  Open chart <ArrowUpRight className="h-3 w-3" />
                </a>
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
              <div><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--ex-muted)]">Rank / size</div><div className="mt-1 font-mono text-lg font-semibold text-[var(--ex-text)]">{fmtCompact(selected.marketCap || selected.volume)}</div></div>
            </div>
          </Panel>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <Panel title="What the colours mean">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              Green is positive over the selected period, red is negative. Intensity rises with the absolute move.
              Bubble size tracks the metric shown by the selected layout; it is not a market-cap-weighted index.
            </p>
          </Panel>
          <Panel title="Coverage">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              Crypto, FX, commodities, sector proxies and a large-cap stock set are covered. It is a reference map,
              not the full listed universe — the screener has the deeper row set.
            </p>
          </Panel>
          <Panel title="Data honesty">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              Where an upstream feed fails, the map labels the gap instead of drawing a made-up move.
              Live vs delayed is shown above and repeated on the instrument panel.
            </p>
          </Panel>
        </div>
      </div>
    </MarketLabShell>
  );
}
