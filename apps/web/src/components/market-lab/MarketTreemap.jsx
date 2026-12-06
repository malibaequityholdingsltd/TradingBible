import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Loader2, RefreshCw } from 'lucide-react';
import { fmtPct, fmtPrice } from '@/lib/marketLab';

// TradingView-style heatmap board: weighted rectangles grouped by market or
// sector, coloured by period return. It is deliberately a treemap, not a
// bubble field, so size comparison and sector rotation stay readable.
const STOCK_SECTORS = {
  Technology: 'AAPL MSFT NVDA META NFLX ADBE CRM INTC AMD ORCL CSCO ACN TXN QCOM IBM AVGO AMAT MU LRCX KLAC ADI PANW NOW INTU',
  Financials: 'JPM V MA BAC WFC GS AFL PRU',
  Healthcare: 'JNJ PFE ABBV MRK TMO DHR LLY UNH AMGN GILD ISRG SYK BSX',
  'Consumer': 'WMT PG HD KO PEP MCD NKE COST PM MDLZ CL LOW TJX F GM MO BKNG RCL UAL DAL MSI',
  Energy: 'XOM CVX',
  Industrials: 'HON UPS GE CAT BA ETN EMR MMM FDX UNP CSX NOC LMT RTX ADP',
  Materials: 'LIN SHW APD',
  Utilities: 'NEE DUK D EXC',
  'Real Estate': 'AMT PLD EQIX',
  Communication: 'DIS T VZ',
};
const SECTOR_OF = new Map(
  Object.entries(STOCK_SECTORS).flatMap(([sector, symbols]) =>
    symbols.split(' ').map((symbol) => [symbol, sector])),
);

const CRYPTO_GROUPS = {
  Majors: 'BTCUSD ETHUSD BNBUSD SOLUSD XRPUSD',
  'Layer 1 / 2': 'ADAUSD AVAXUSD DOTUSD TRXUSD ATOMUSD NEARUSD APTUSD ARBUSD OPUSD SUIUSD SEIUSD TIAUSD ICPUSD ETCUSD STXUSD IMXUSD HBARUSD VETUSD ALGOUSD QNTUSD THETAUSD EGLDUSD KASUSD FETUSD RENDERUSD',
  DeFi: 'UNIUSD AAVEUSD MKRUSD LDOUSD ENAUSD PENDLEUSD JUPUSD PYTHUSD GRTUSD RUNEUSD',
  Memes: 'DOGEUSD SHIBUSD PEPEUSD BONKUSD WIFUSD FLOKIUSD',
  Payments: 'LTCUSD XLMUSD',
};
const CRYPTO_GROUP_OF = new Map(
  Object.entries(CRYPTO_GROUPS).flatMap(([group, symbols]) =>
    symbols.split(' ').map((symbol) => [symbol, group])),
);
const FOREX_GROUPS = {
  'US dollar': 'EURUSD GBPUSD USDJPY USDCHF AUDUSD USDCAD NZDUSD USDSGD USDHKD USDMXN USDZAR USDTRY USDSEK USDNOK',
  Euro: 'EURGBP EURJPY EURCHF EURAUD EURNZD EURCAD EURSEK EURNOK EURZAR EURMXN',
  'Sterling': 'GBPAUD GBPCAD GBPNZD GBPCHF GBPZAR',
  'Commodity dollars': 'AUDCAD AUDNZD AUDCHF NZDCAD NZDCHF NZDJPY CADJPY CADCHF',
};
const FOREX_GROUP_OF = new Map(
  Object.entries(FOREX_GROUPS).flatMap(([group, symbols]) =>
    symbols.split(' ').map((symbol) => [symbol, group])),
);
const ETF_GROUPS = {
  'US equity': 'SPY QQQ DIA IWM VTI VOO IVV',
  'International equity': 'VEA VWO IEFA EEM EWJ',
  'Fixed income': 'AGG BND TLT IEF SHY LQD HYG',
  Commodities: 'GLD SLV USO',
  Sectors: 'XLE XLK XLF XLV XLY XLI XLB XLU XLRE XLC SMH SOXX XBI KRE XRT XHB JETS TAN ICLN',
  'Thematic / crypto': 'ARKK ARKG ARKW IBIT FBTC BITO',
  Currency: 'UUP FXE FXY',
};
const ETF_GROUP_OF = new Map(
  Object.entries(ETF_GROUPS).flatMap(([group, symbols]) =>
    symbols.split(' ').map((symbol) => [symbol, group])),
);
const COMMODITY_GROUPS = {
  Metals: 'XAUUSD XAGUSD PLATINUM PALLADIUM COPPER ALUMUSD ZINCUSD NICKELUSD',
  Energy: 'WTIUSD BRENT NATGAS GASOLINEUSD HEATOILUSD',
  Agriculture: 'WHEAT CORN SOYUSD SUGARUSD COFFEEUSD COCOAUSD COTTONUSD',
};
const COMMODITY_GROUP_OF = new Map(
  Object.entries(COMMODITY_GROUPS).flatMap(([group, symbols]) =>
    symbols.split(' ').map((symbol) => [symbol, group])),
);

function groupFor(cell, type) {
  if (type === 'stock') return SECTOR_OF.get(cell.symbol) || 'Other';
  if (type === 'crypto') return CRYPTO_GROUP_OF.get(cell.symbol) || 'Other';
  if (type === 'forex') return FOREX_GROUP_OF.get(cell.symbol) || 'Other';
  if (type === 'commodity') return COMMODITY_GROUP_OF.get(cell.symbol) || 'Other';
  if (type === 'etf') return ETF_GROUP_OF.get(cell.symbol) || 'Other';
  if (type === 'sector') return 'Sector proxies';
  if (type === 'all') {
    if (cell.market === 'stock') return SECTOR_OF.get(cell.symbol) || 'Other';
    if (cell.market === 'crypto') return CRYPTO_GROUP_OF.get(cell.symbol) || 'Crypto';
    if (cell.market === 'forex') return 'Forex';
    if (cell.market === 'commodity') return COMMODITY_GROUP_OF.get(cell.symbol) || 'Commodities';
    if (cell.market === 'etf') return ETF_GROUP_OF.get(cell.symbol) || 'ETFs';
    if (cell.market === 'sector') return 'Sector proxies';
    return cell.market || 'Other';
  }
  return 'Market';
}

function weightOf(cell) {
  const size = Number(cell.marketCap) || Number(cell.quoteVolume) || Number(cell.volume) || 0;
  // When a provider gives no size, every such tile gets equal weight. Size
  // must never be inferred from the move it is supposed to visualise.
  return size > 0 ? size : 1;
}

function tileColor(change) {
  const pct = Number(change) || 0;
  const cap = Math.min(Math.abs(pct) / 6, 1);
  if (pct >= 0) return `hsl(147 58% ${12 + cap * 20}%)`;
  return `hsl(356 62% ${12 + cap * 21}%)`;
}

// Binary-weighted treemap. Recursively halves the list around the weight
// median and alternates direction by the current rectangle's aspect ratio.
// This produces a stable, readable mosaic without pulling in a layout lib.
function layout(items, x, y, w, h, gap = 2) {
  if (!items.length || w <= 0 || h <= 0) return [];
  if (items.length === 1) return [{ item: items[0], x, y, w, h }];
  const total = items.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return [];
  let acc = 0;
  let split = 1;
  for (let i = 0; i < items.length - 1; i += 1) {
    acc += items[i].weight;
    split = i + 1;
    if (acc >= total / 2) break;
  }
  const left = items.slice(0, split);
  const right = items.slice(split);
  const leftWeight = left.reduce((sum, entry) => sum + entry.weight, 0);
  const ratio = Math.min(Math.max(leftWeight / total, 0.05), 0.95);
  if (w >= h) {
    const leftW = Math.max(1, (w - gap) * ratio);
    return [
      ...layout(left, x, y, leftW, h, gap),
      ...layout(right, x + leftW + gap, y, w - leftW - gap, h, gap),
    ];
  }
  const topH = Math.max(1, (h - gap) * ratio);
  return [
    ...layout(left, x, y, w, topH, gap),
    ...layout(right, x, y + topH + gap, w, h - topH - gap, gap),
  ];
}

function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setSize({ w: Math.max(0, Math.round(rect.width)), h: Math.max(0, Math.round(rect.height)) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

export default function MarketTreemap({ cells, type, period, status, onRetry, onSelect, selected }) {
  const boardRef = useRef(null);
  const size = useSize(boardRef);

  const groups = useMemo(() => {
    const map = new Map();
    for (const cell of cells || []) {
      const label = groupFor(cell, type);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push({ ...cell, weight: weightOf(cell) });
    }
    return [...map.entries()]
      .map(([label, rows]) => ({
        label,
        rows: rows.sort((a, b) => b.weight - a.weight),
        weight: rows.reduce((sum, row) => sum + row.weight, 0),
      }))
      .sort((a, b) => b.weight - a.weight);
  }, [cells, type]);

  const groupRects = useMemo(
    () => layout(groups, 0, 0, size.w, size.h, 3),
    [groups, size.w, size.h],
  );

  if (status === 'loading' && !cells?.length) {
    return (
      <div className="grid h-full min-h-[420px] place-items-center rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] text-sm text-[var(--ex-muted)]">
        <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading the heatmap…</span>
      </div>
    );
  }

  if (status === 'error' && !cells?.length) {
    return (
      <div className="grid h-full min-h-[420px] place-items-center rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] px-6 text-center">
        <div>
          <Flame className="mx-auto h-6 w-6 text-[var(--ex-warning)]" />
          <p className="mt-2 text-sm font-semibold text-[var(--ex-text)]">The heatmap feed did not answer</p>
          <p className="mt-1 text-xs text-[var(--ex-muted)]">No values are drawn for a failed feed. Retry the provider request.</p>
          <button type="button" onClick={onRetry} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-1.5 text-xs font-semibold text-[var(--ex-accent)]">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={boardRef} className="relative h-full min-h-[520px] w-full overflow-hidden rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)]">
      {groupRects.map((groupRect) => {
        const headerH = groupRect.w > 150 && groupRect.h > 90 ? 19 : 0;
        const innerX = groupRect.x + 2;
        const innerY = groupRect.y + headerH + 2;
        const innerW = Math.max(0, groupRect.w - 4);
        const innerH = Math.max(0, groupRect.h - headerH - 4);
        const children = layout(groupRect.item.rows, innerX, innerY, innerW, innerH, 2);
        return (
          <div key={groupRect.item.label}>
            <div
              className="absolute overflow-hidden rounded-[4px] border border-white/10 bg-black/20"
              style={{ left: groupRect.x, top: groupRect.y, width: groupRect.w, height: groupRect.h }}
            >
              {headerH > 0 && (
                <div className="flex h-[19px] items-center justify-between gap-2 bg-black/55 px-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white/75">
                  <span className="truncate">{groupRect.item.label}</span>
                  <span className="shrink-0 text-white/50">{groupRect.item.rows.length}</span>
                </div>
              )}
            </div>
            {children.map(({ item, x, y, w, h }) => {
              const active = selected?.symbol === item.symbol;
              const showName = w >= 72 && h >= 54;
              const showPrice = w >= 94 && h >= 72;
              return (
                <button
                  key={item.symbol}
                  type="button"
                  title={`${item.name || item.symbol} · ${fmtPct(item.changePercent)}`}
                  onClick={() => onSelect?.(item)}
                  className={`absolute overflow-hidden rounded-[3px] border text-left transition hover:z-10 hover:border-white/70 hover:brightness-125 ${active ? 'z-10 border-[var(--ex-accent)] ring-1 ring-[var(--ex-accent)]' : 'border-black/30'}`}
                  style={{
                    left: x,
                    top: y,
                    width: w,
                    height: h,
                    background: tileColor(item.changePercent),
                    color: '#f7f7fa',
                  }}
                >
                  <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-center">
                    <span className="max-w-full truncate font-mono text-[10px] font-extrabold leading-none tracking-tight sm:text-[11px]">{item.symbol.replace('USD', '')}</span>
                    <span className="font-mono text-[9px] font-semibold leading-none text-white/85 sm:text-[10px]">{fmtPct(item.changePercent)}</span>
                    {showName && <span className="mt-0.5 line-clamp-1 max-w-full text-[9px] leading-tight text-white/65">{item.name}</span>}
                    {showPrice && <span className="font-mono text-[9px] text-white/55">{fmtPrice(item.price)}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
      {status === 'error' && cells?.length > 0 && (
        <div className="pointer-events-none absolute left-2 top-2 z-20 rounded-md border border-[var(--ex-warning)]/30 bg-[var(--ex-panel)]/95 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--ex-warning)] shadow">
          Refresh failed · showing last verified snapshot
        </div>
      )}
      {!cells?.length && status === 'ready' && (
        <div className="grid h-full min-h-[420px] place-items-center text-sm text-[var(--ex-muted)]">No instruments returned for {type} · {period}.</div>
      )}
    </div>
  );
}
