import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Search, Move3d, BarChart3, Grid2x2, TrendingUp, TrendingDown, Flame, RefreshCw } from 'lucide-react';
import { useHeatmap } from '@/hooks/useHeatmap';
import { useI18n } from '@/lib/i18n';
import { txt, numOrNull } from '@/lib/safeRender';

// CryptoBubbles — cryptobubbles.net-style interactive 3D bubble visualization
// for every market (crypto, forex, commodities, sectors, stocks).
// Bubbles drift continuously around the box (no center clustering), bounce off
// walls and each other, and are fully draggable. Size tracks the move (or
// volume); color shows direction with intensity via the selected theme.
// Search fades non-matches, hover shows price/volume tooltip, click opens chart.

// Full design themes: bubble colors + stage + labels + accents in one pick.
// Persists under the same key as the old color schemes (unknown ids fall
// back to Gold Glass).
const THEMES = {
  goldglass: {
    name: 'Gold Design', up: '16,185,129', down: '239,68,68',
    dark: true, label: '#fffbe8', bubbleOutline: 'rgba(0,0,0,0.35)',
    accent: '#d4af37', activeBg: 'linear-gradient(to right, #f4e6a8, #c99a25)', activeText: '#0a0a0f',
    medalBg: 'rgba(212,175,55,0.12)', fieldBg: 'radial-gradient(ellipse at 50% 32%, rgba(212,175,55,0.12), rgba(0,0,0,0) 62%), radial-gradient(ellipse at 85% 95%, rgba(212,175,55,0.05), rgba(0,0,0,0) 55%)', vignette: true,
  },
  amber: {
    name: 'Amber Design', up: '255,180,0', down: '255,106,0',
    dark: true, label: '#fff4e2', bubbleOutline: 'rgba(0,0,0,0.45)',
    accent: '#ffb000', activeBg: 'linear-gradient(to right, #ffd54d, #ff9e00)', activeText: '#140d00',
    medalBg: 'rgba(255,176,0,0.12)', fieldBg: 'radial-gradient(ellipse at 50% 40%, rgba(255,176,0,0.08), rgba(0,0,0,0) 65%), radial-gradient(ellipse at 12% 88%, rgba(255,106,0,0.07), rgba(0,0,0,0) 55%)', vignette: true,
  },
  neon: {
    name: 'Neon Design', up: '34,211,238', down: '244,114,182',
    dark: true, label: '#eafcff', bubbleOutline: 'rgba(0,0,0,0.45)',
    accent: '#22d3ee', activeBg: 'linear-gradient(to right, #67e8f9, #e879f9)', activeText: '#05010f',
    medalBg: 'rgba(34,211,238,0.12)', fieldBg: 'radial-gradient(ellipse at 50% 40%, rgba(88,28,135,0.28), rgba(0,0,0,0) 65%), linear-gradient(to bottom, rgba(8,47,73,0.35), rgba(0,0,0,0) 55%)', vignette: true,
  },
  mono: {
    name: 'Silver Design', up: '226,232,240', down: '71,85,105',
    dark: true, label: '#f1f5f9', bubbleOutline: 'rgba(0,0,0,0.55)',
    accent: '#cbd5e1', activeBg: 'linear-gradient(to right, #f1f5f9, #94a3b8)', activeText: '#0b0f16',
    medalBg: 'rgba(203,213,225,0.10)', fieldBg: 'radial-gradient(ellipse at 50% 28%, rgba(148,163,184,0.16), rgba(0,0,0,0) 60%), radial-gradient(ellipse at 88% 92%, rgba(71,85,105,0.20), rgba(0,0,0,0) 55%), linear-gradient(to bottom, #1b2430 0%, #0d1219 60%, #070b10 100%)', vignette: true,
  },
  meadow: {
    name: 'Grass Design', up: '255,236,180', down: '235,70,55',
    dark: true, label: '#fafff2', bubbleOutline: 'rgba(0,0,0,0.4)',
    accent: '#a5d6a7', activeBg: 'linear-gradient(to right, #f4e6a8, #c99a25)', activeText: '#0a0a0f',
    medalBg: 'rgba(255,255,255,0.12)',
    fieldBg: 'repeating-linear-gradient(115deg, rgba(255,255,255,0.035) 0 2px, rgba(0,0,0,0) 2px 7px), radial-gradient(ellipse at 50% 28%, rgba(200,235,150,0.28), rgba(0,0,0,0) 60%), radial-gradient(ellipse at 18% 92%, rgba(0,0,0,0.28), rgba(0,0,0,0) 55%), linear-gradient(to bottom, #3f8038 0%, #2c5f29 55%, #1d421c 100%)',
    vignette: true,
  },
};
const SCHEME_KEY = 'tb-bubbles-scheme';

function bubbleFill(pct, scheme) {
  // Solid opaque bubbles: intensity encoded as color depth (dim when flat,
  // full vivid color on big moves) instead of transparency.
  const cap = Math.min(Math.abs(pct) / 8, 1);
  const f = 0.45 + cap * 0.55;
  const c = (pct >= 0 ? scheme.up : scheme.down).split(',').map(Number);
  return `rgb(${Math.round(c[0] * f)},${Math.round(c[1] * f)},${Math.round(c[2] * f)})`;
}

function bubbleStroke(pct, scheme) {
  const c = pct >= 0 ? scheme.up : scheme.down;
  return `rgb(${c})`;
}

function fmtPrice(n) {
  if (n == null) return '—';
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (n >= 1) return n.toFixed(2);
  return n.toFixed(4);
}

function fmtVol(qv) {
  if (!qv) return '—';
  if (qv >= 1e9) return `$${(qv / 1e9).toFixed(2)}B`;
  if (qv >= 1e6) return `$${(qv / 1e6).toFixed(1)}M`;
  if (qv >= 1e3) return `$${(qv / 1e3).toFixed(0)}K`;
  return `$${qv.toFixed(0)}`;
}

function radiusFor(cell, mode, volStats, compact = false, relRange = null) {
  // Compact ("All" view, 240 bubbles): scaled to fit the crowd while staying readable.
  const k = compact ? 0.72 : 1;
  if (mode === 'volume') {
    const { min, max } = volStats;
    const v = Math.log10(Math.max(cell.quoteVolume || 0, 1));
    const t = max > min ? Math.min(Math.max((v - min) / (max - min), 0), 1) : 0.5;
    return (20 + t * 40) * k; // 20–60, or ~14–43 compact
  }
  // relRange (All view): auto-size relative to the page's own move spread so
  // forex-sized moves and crypto-sized moves share the full size range.
  if (relRange && relRange.max > relRange.min) {
    const t = Math.min(Math.max((Math.abs(cell.changePercent || 0) - relRange.min) / (relRange.max - relRange.min), 0), 1);
    return (24 + t * 44) * k;
  }
  const cap = Math.min(Math.abs(cell.changePercent || 0) / 8, 1);
  return (28 + cap * 52) * k; // 28–80, or ~20–58 compact
}

const PAGE_SIZE = 100;

// Primary listing venue per symbol (drives the exchange filter).
// Crypto default Binance, forex OANDA, commodities Spot, sectors NYSE;
// stocks/ETFs default NYSE unless listed here as NASDAQ.
const NASDAQ_STOCKS = new Set(
  'AAPL MSFT GOOGL AMZN TSLA META NVDA NFLX AMD INTC CSCO ADBE COST GILD AMGN ISRG MU AMAT LRCX KLAC ADI PANW INTU BKNG CSX ADP AVGO EQIX MDLZ PEP TXN QCOM HON EXC UAL'.split(' '),
);
const EXCHANGE_LABEL = { binance: 'Binance', nyse: 'NYSE', nasdaq: 'NASDAQ', oanda: 'OANDA', spot: 'Spot' };
const EXCHANGES_BY_TYPE = {
  crypto: ['binance', 'spot'],
  stock: ['nyse', 'nasdaq'],
  etf: ['nyse', 'nasdaq'],
  sector: ['nyse'],
  forex: ['oanda'],
  commodity: ['spot'],
  all: ['binance', 'nyse', 'nasdaq', 'oanda', 'spot'],
};
function exchangeOf(cell, type) {
  // Attribute crypto to a venue only when the cell actually came from that
  // venue. Aggregated CoinGecko/Yahoo fallback cells are "Spot", never
  // mislabelled as Binance.
  const m = cell.market || type;
  if (m === 'crypto') return cell.source === 'binance' ? 'binance' : cell.source === 'coinbase' ? 'coinbase' : 'spot';
  if (m === 'forex') return 'oanda';
  if (m === 'commodity') return 'spot';
  if (m === 'sector') return 'nyse';
  if (m === 'stock' || m === 'etf') return NASDAQ_STOCKS.has(cell.symbol) ? 'nasdaq' : 'nyse';
  return 'spot';
}
function exchangeMatch(cell, type, exchange) {
  if (exchange === 'all') return true;
  return exchangeOf(cell, type) === exchange;
}

export default function CryptoBubbles({ type = 'crypto', period, onSelect, fill = false }) {
  const { t } = useI18n();
  const { cells, status, retry, delayed, source } = useHeatmap(type, period, 15000);
  const [mode, setMode] = useState('move'); // 'move' | 'volume'
  const [schemeId, setSchemeId] = useState(() => {
    try { return THEMES[localStorage.getItem(SCHEME_KEY)] ? localStorage.getItem(SCHEME_KEY) : 'meadow'; }
    catch { return 'meadow'; }
  });
  const scheme = THEMES[schemeId] || THEMES.meadow;
  const pickScheme = (id) => {
    setSchemeId(id);
    try { localStorage.setItem(SCHEME_KEY, id); } catch { /* ignore */ }
  };
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [exchange, setExchange] = useState('all');
  // New market/period starts back on page one.
  useEffect(() => { setPage(0); setExchange('all'); }, [type, period]);
  const [hover, setHover] = useState(null); // {cell, x, y}
  const wrapRef = useRef(null);
  const [size, setSize] = useState({ w: 800, h: 460 });
  const nodesRef = useRef(new Map());
  const timeRef = useRef(0);
  const frameRef = useRef(0);
  const [, force] = useState(0);

  // Exchange filter first, then search/pagination operate on the subset.
  const availExchanges = EXCHANGES_BY_TYPE[type] || ['spot'];
  const filteredCells = exchange === 'all' ? cells : cells.filter((c) => exchangeMatch(c, type, exchange));

  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const matchSet = useMemo(() => {
    if (!q) return null;
    return new Set(filteredCells.filter((c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)).map((c) => c.symbol));
  }, [filteredCells, q]);

  // Pagination: 100 bubbles per page (searching shows all matches at once).
  const pageCount = Math.max(1, Math.ceil(filteredCells.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visibleCells = searching
    ? filteredCells.filter((c) => matchSet.has(c.symbol))
    : filteredCells.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const volStats = useMemo(() => {
    const logs = visibleCells.map((c) => Math.log10(Math.max(c.quoteVolume || 0, 1))).sort((a, b) => a - b);
    // Clip at the 95th percentile so one giant (e.g. BTC) can't dwarf the field.
    const p95 = logs.length ? logs[Math.min(logs.length - 1, Math.floor(0.95 * (logs.length - 1)))] : 1;
    return { min: logs.length ? logs[0] : 0, max: Math.max(p95, logs.length ? logs[0] + 0.5 : 1) };
  }, [visibleCells]);

  // All-view auto-sizing: normalize move sizes to the visible page's own
  // spread so small forex moves and large crypto moves share the size range.
  const relRange = useMemo(() => {
    if (type !== 'all' || mode !== 'move' || !visibleCells.length) return null;
    const mags = visibleCells.map((c) => Math.abs(c.changePercent || 0));
    return { min: Math.min(...mags), max: Math.max(...mags) };
  }, [type, mode, visibleCells]);

  // Measure container.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: Math.max(300, r.width), h: Math.max(300, Math.round(fill ? r.height : 460)) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);

  // Sync nodes with the visible page (keep positions across refreshes).
  const compact = type === 'all';
  useEffect(() => {
    const map = nodesRef.current;
    const seen = new Set();
    visibleCells.forEach((c) => {
      seen.add(c.symbol);
      const r = radiusFor(c, mode, volStats, compact, relRange);
      const n = map.get(c.symbol);
      if (n) { n.cell = c; n.r = r; }
      else {
        // Random spread position + slow cruising velocity (never settles).
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.15 + Math.random() * 0.25;
        map.set(c.symbol, {
          cell: c, r,
          x: r + Math.random() * Math.max(size.w - r * 2, 1),
          y: r + Math.random() * Math.max(size.h - r * 2, 1),
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          phase: Math.random() * Math.PI * 2,
        });
      }
    });
    [...map.keys()].forEach((k) => { if (!seen.has(k)) map.delete(k); });
  }, [visibleCells, mode, volStats, relRange, compact, size.w, size.h]);

  // Physics loop: continuous drift around the box — no center pull.
  // Bubbles cruise at a steady speed, ride a slow flowing current, bounce off
  // walls, and push each other apart softly on contact. They never settle.
  // The All view keeps extra separation so labels never touch each other.
  // Every node also keeps a short position trail — the time dimension (4D):
  // direction and speed read straight off the motion ribbon.
  useEffect(() => {
    let raf;
    const t0 = Date.now();
    const MIN_SPD = 0.15, MAX_SPD = 0.7;
    const PAD = compact ? 14 : 6;
    const step = () => {
      const map = nodesRef.current;
      const nodes = [...map.values()];
      const t = (Date.now() - t0) / 1000;
      timeRef.current = t;
      frameRef.current += 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (a.drag) continue;
        // Gentle flowing current so paths curve instead of going straight.
        a.vx += Math.sin(t * 0.5 + a.phase + a.y / 220) * 0.005;
        a.vy += Math.cos(t * 0.4 + a.phase + a.x / 260) * 0.005;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          if (b.drag) continue;
          const dx = b.x - a.x; const dy = b.y - a.y;
          const min = a.r + b.r + PAD;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < min * min) {
            const d = Math.sqrt(d2);
            const push = ((min - d) / d) * 0.05;
            a.vx -= dx * push; a.vy -= dy * push;
            b.vx += dx * push; b.vy += dy * push;
          }
        }
      }
      nodes.forEach((n) => {
        if (n.drag) return;
        // Enforce cruising speed band — bubbles always keep moving.
        const spd = Math.hypot(n.vx, n.vy);
        if (spd < MIN_SPD) {
          const ang = spd > 0.01 ? Math.atan2(n.vy, n.vx) : Math.random() * Math.PI * 2;
          n.vx = Math.cos(ang) * MIN_SPD; n.vy = Math.sin(ang) * MIN_SPD;
        } else if (spd > MAX_SPD) {
          n.vx = (n.vx / spd) * MAX_SPD; n.vy = (n.vy / spd) * MAX_SPD;
        }
        n.x += n.vx; n.y += n.vy;
        if (n.x < n.r) { n.x = n.r; n.vx = Math.abs(n.vx); }
        if (n.x > size.w - n.r) { n.x = size.w - n.r; n.vx = -Math.abs(n.vx); }
        if (n.y < n.r) { n.y = n.r; n.vy = Math.abs(n.vy); }
        if (n.y > size.h - n.r) { n.y = size.h - n.r; n.vy = -Math.abs(n.vy); }
        // Trail ribbon: one point every 3rd frame, 8 points deep.
        if (frameRef.current % 3 === 0) {
          if (!n.trail) n.trail = [];
          n.trail.push([n.x, n.y]);
          if (n.trail.length > 8) n.trail.shift();
        }
      });
      // Render at ~30fps (physics stays 60fps) — halves React work, motion
      // stays smooth while scrolling and batteries last longer.
      if (frameRef.current % 2 === 0) force((f) => f + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [size.w, size.h, compact]);

  const toLocal = useCallback((e) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const onPointerDown = useCallback((e, node) => {
    e.stopPropagation();
    node.drag = true;
    const move = (ev) => {
      const p = toLocal(ev);
      node.x = Math.max(node.r, Math.min(size.w - node.r, p.x));
      node.y = Math.max(node.r, Math.min(size.h - node.r, p.y));
      node.vx = 0; node.vy = 0;
    };
    const up = () => {
      node.drag = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }, [toLocal, size.w]);

  const stats = useMemo(() => {
    if (!cells.length) return { gainer: null, loser: null, active: null };
    const byPct = [...cells].sort((a, b) => b.changePercent - a.changePercent);
    const byVol = [...cells].sort((a, b) => (b.quoteVolume || 0) - (a.quoteVolume || 0));
    return { gainer: byPct[0], loser: byPct[byPct.length - 1], active: byVol[0] };
  }, [cells]);

  const nodes = [...nodesRef.current.values()];
  // Labels follow each theme's text color.
  const labelColor = scheme.label;

  return (
    <div className={fill ? 'flex h-full min-h-0 flex-col' : undefined}>
      {/* Premium glass control bar: search + size mode + live status */}
      <div className="mb-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[#d4af37]/15 bg-gradient-to-b from-white/[0.04] to-transparent p-2 shadow-[0_8px_32px_rgba(0,0,0,0.25)] backdrop-blur">
        <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#d4af37]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('hm.searchPh', null, `Search ${type}…`)}
            className="w-full rounded-xl border border-[#d4af37]/15 bg-black/30 py-2 pl-9 pr-3 text-sm text-[#f5f5f7] outline-none placeholder:text-[#636366] focus:border-[#d4af37]/50"
          />
        </div>
        <div className="flex overflow-hidden rounded-xl border border-[#d4af37]/20 bg-black/30 p-0.5">
          <button
            onClick={() => setMode('move')}
            title={t('hm.sizeMove', null, 'Bubble size = move size')}
            style={mode === 'move' ? { background: scheme.activeBg, color: scheme.activeText } : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mode === 'move' ? '' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
          >
            <Move3d className="h-3.5 w-3.5" />{t('hm.move', null, 'Move')}
          </button>
          <button
            onClick={() => setMode('volume')}
            title={t('hm.sizeVol', null, 'Bubble size = 24h volume')}
            style={mode === 'volume' ? { background: scheme.activeBg, color: scheme.activeText } : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${mode === 'volume' ? '' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
          >
            <BarChart3 className="h-3.5 w-3.5" />{t('hm.volume', null, 'Volume')}
          </button>
        </div>
        <span title={source ? `Source: ${source}` : undefined} className={`ml-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold text-[#8e8e93] ${status === 'error' ? 'border-red-400/20 bg-red-400/5' : delayed ? 'border-amber-400/20 bg-amber-400/5' : 'border-emerald-400/20 bg-emerald-400/5'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${status === 'ready' ? (delayed ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse') : status === 'error' ? 'bg-red-400' : 'bg-[#d4af37]'}`} />
          {status === 'error'
            ? t('hm.feedError', null, 'Feed unavailable')
            : status === 'loading' && !cells.length
              ? t('hm.loadingShort', null, 'Loading feed…')
              : delayed
                ? t('hm.delayed15s', null, 'Delayed · refreshes every 15s')
                : t('hm.live15s', null, 'Live · refreshes every 15s')}
          {source && <span className="hidden font-normal text-[#8e8e93] md:inline">· {source}</span>}
        </span>
      </div>
      {source && <p className="-mt-1 mb-2 text-right text-[10px] text-[#8e8e93] md:hidden">Source: {source}</p>}

      {/* Design themes */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[#8e8e93]">{t('hm.design', null, 'Design')}</span>
        {Object.entries(THEMES).map(([id, sc]) => (
          <button
            key={id}
            onClick={() => pickScheme(id)}
            title={sc.name}
            style={schemeId === id ? { borderColor: sc.accent } : undefined}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${schemeId === id ? 'bg-white/[0.04] text-[#f5f5f7]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'}`}
          >
            <span className="flex overflow-hidden rounded-full">
              <span className="h-3 w-3" style={{ background: `rgb(${sc.up})` }} />
              <span className="h-3 w-3" style={{ background: `rgb(${sc.down})` }} />
            </span>
            {sc.name}
          </button>
        ))}
      </div>

      {/* Exchanges + pages */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {availExchanges.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-[#8e8e93]">{t('hm.exchange', null, 'Exchange')}</span>
            <div className="flex overflow-hidden rounded-xl border border-[#d4af37]/15">
              <button
                onClick={() => { setExchange('all'); setPage(0); }}
                className={`px-3 py-1.5 text-xs font-medium transition ${exchange === 'all' ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
              >
                {t('hm.allEx', null, 'All')}
              </button>
              {availExchanges.map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setExchange(ex); setPage(0); }}
                  className={`px-3 py-1.5 text-xs font-medium transition ${exchange === ex ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}
                >
                  {EXCHANGE_LABEL[ex]}
                </button>
              ))}
            </div>
          </div>
        )}
        {pageCount > 1 && !searching && (
          <div className="ml-auto flex items-center gap-1.5">
            <button
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-lg border border-[#d4af37]/15 px-2.5 py-1.5 text-xs text-[#8e8e93] transition hover:text-[#f5f5f7] disabled:opacity-30"
            >
              ←
            </button>
            {Array.from({ length: pageCount }).map((_, i) => {
              const start = i * PAGE_SIZE + 1;
              const end = Math.min((i + 1) * PAGE_SIZE, filteredCells.length);
              return (
                <button
                  key={i}
                  onClick={() => setPage(i)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs transition ${i === safePage ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'border border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'}`}
                >
                  {start}–{end}
                </button>
              );
            })}
            <button
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              className="rounded-lg border border-[#d4af37]/15 px-2.5 py-1.5 text-xs text-[#8e8e93] transition hover:text-[#f5f5f7] disabled:opacity-30"
            >
              →
            </button>
          </div>
        )}
      </div>

      {/* Movers strip (global: across all pages/exchanges) */}
      {cells.length > 0 && (
        <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { icon: TrendingUp, label: t('hm.topGainer', null, 'Top gainer'), cell: stats.gainer, cls: 'text-emerald-400' },
            { icon: TrendingDown, label: t('hm.topLoser', null, 'Top loser'), cell: stats.loser, cls: 'text-red-400' },
            { icon: Flame, label: t('hm.mostActive', null, 'Most active'), cell: stats.active, cls: 'text-[#d4af37]' },
          ].map(({ icon: Icon, label, cell, cls }, ri) => {
            const mag = cell ? Math.abs(cell.changePercent || 0) : 0;
            const maxMag = Math.max(0.01, ...cells.map((c) => Math.abs(c.changePercent || 0)));
            return (
            <button
              key={label}
              onClick={() => cell && onSelect?.(cell)}
              className="group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-[#d4af37]/12 bg-gradient-to-b from-white/[0.04] to-transparent px-4 py-3 text-left shadow-[0_8px_32px_rgba(0,0,0,0.25)] transition hover:border-[#d4af37]/40"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl font-mono text-sm font-bold" style={{ background: scheme.medalBg, color: scheme.accent }}>
                {ri + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8e8e93]">
                  <Icon className={`h-3.5 w-3.5 ${cls}`} />{label}
                </span>
                <span className="mt-0.5 block truncate font-mono text-base font-bold text-[#f5f5f7]">
                  {cell ? `${txt(cell.symbol, '').replace('USD', '')} ` : '—'}
                  {cell && (() => { const c = numOrNull(cell.changePercent); return <span className={cls}>{c == null ? '—' : `${c >= 0 ? '+' : ''}${c}%`}</span>; })()}
                </span>
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/5">
                  <span className="block h-full rounded-full transition-all" style={{ width: `${Math.min(100, (mag / maxMag) * 100)}%`, background: scheme.accent }} />
                </span>
              </span>
            </button>
            );
          })}
        </div>
      )}

      {/* Bubble field */}
      <div ref={wrapRef} className={`relative w-full touch-none select-none overflow-hidden rounded-2xl border border-[#d4af37]/20 shadow-[0_0_80px_rgba(212,175,55,0.10),0_24px_80px_rgba(0,0,0,0.5)]${fill ? ' min-h-[240px] flex-1' : ''}`} style={{ ...(fill ? {} : { height: 460 }), ...(scheme.fieldBg ? { background: scheme.fieldBg } : {}) }}>
        <div className="pointer-events-none absolute inset-0 grain opacity-20" />
        {status === 'loading' && !cells.length ? (
          <div className="grid h-full place-items-center text-sm text-[#8e8e93]">{t('mkt.loadingHeat')}</div>
        ) : status === 'error' && !cells.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="max-w-xs text-sm text-[#8e8e93]">{t('mkt.heatFail', null, 'Could not load market data. Start the API server, then retry.')}</p>
            <button onClick={retry} className="flex items-center gap-2 rounded-xl border border-[#d4af37]/25 px-4 py-2 text-xs font-semibold text-[#d4af37] transition hover:border-[#d4af37]/60"><RefreshCw className="h-3.5 w-3.5" />{t('c.retry', null, 'Retry')}</button>
          </div>
        ) : status === 'ready' && !cells.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#d4af37]/20 bg-[#d4af37]/10 text-[#d4af37]"><BarChart3 className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-[#f5f5f7]">No {type === 'all' ? 'market' : type} data for {period}</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8e8e93]">The feed returned no instruments for this view. Try another period, or refresh the feed.</p>
            </div>
            <button onClick={retry} className="flex items-center gap-2 rounded-xl border border-[#d4af37]/25 px-4 py-2 text-xs font-semibold text-[#d4af37] transition hover:border-[#d4af37]/60"><RefreshCw className="h-3.5 w-3.5" />{t('c.retry', null, 'Retry')}</button>
          </div>
        ) : status === 'ready' && !filteredCells.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#d4af37]/20 bg-[#d4af37]/10 text-[#d4af37]"><Grid2x2 className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-[#f5f5f7]">No instruments on {EXCHANGE_LABEL[exchange] || exchange}</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8e8e93]">This venue has no markets in the current view. Show every venue instead.</p>
            </div>
            <button onClick={() => setExchange('all')} className="rounded-xl border border-[#d4af37]/25 px-4 py-2 text-xs font-semibold text-[#d4af37] transition hover:border-[#d4af37]/60">Show all venues</button>
          </div>
        ) : status === 'ready' && !visibleCells.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#d4af37]/20 bg-[#d4af37]/10 text-[#d4af37]"><Search className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-[#f5f5f7]">No matches for “{query.trim()}”</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8e8e93]">Try a shorter symbol or clear the search to see the full board.</p>
            </div>
            <button onClick={() => setQuery('')} className="rounded-xl border border-[#d4af37]/25 px-4 py-2 text-xs font-semibold text-[#d4af37] transition hover:border-[#d4af37]/60">Clear search</button>
          </div>
        ) : (
          <svg width="100%" height="100%" viewBox={`0 0 ${size.w} ${size.h}`}>
            <defs>
              {/* 3D sphere shading: clear center → lightly darkened rim */}
              <radialGradient id="bbShade" cx="50%" cy="42%" r="72%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.10)" />
                <stop offset="70%" stopColor="rgba(0,0,0,0)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.25)" />
              </radialGradient>
              <radialGradient id="bbGloss" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </radialGradient>
              {/* HD depth vignette: darkened stage edges so bubbles float */}
              <radialGradient id="bbStage" cx="50%" cy="46%" r="75%">
                <stop offset="0%" stopColor="rgba(0,0,0,0)" />
                <stop offset="78%" stopColor="rgba(0,0,0,0)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.42)" />
              </radialGradient>
            </defs>
            {scheme.vignette && <rect x={0} y={0} width={size.w} height={size.h} fill="url(#bbStage)" />}
            {nodes.map((n) => {
              const dim = matchSet && !matchSet.has(n.cell.symbol);
              const big = Math.abs(n.cell.changePercent) >= 5;
              const tNow = timeRef.current;
              // Live pulse for big movers: expanding signal ring, phase by node.
              const pulse = big && !dim ? (tNow * 0.9 + n.phase) % 1 : -1;
              const fontSize = compact
                ? Math.max(9, Math.min(13, n.r / 2.2))
                : Math.max(11, Math.min(18, n.r / 2.6));
              const pctSize = compact
                ? Math.max(8, Math.min(11, n.r / 2.8))
                : Math.max(10, Math.min(15, n.r / 3.1));
              const showSymbol = !compact || n.r >= 17;
              // Tiny bubbles get a single combined line ("BTC +2.4%") so the
              // name and % can never crowd each other.
              const singleLine = compact && n.r < 26;
              const isHover = hover?.cell.symbol === n.cell.symbol;
              return (
                <g
                  key={n.cell.symbol}
                  transform={`translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`}
                  opacity={dim ? 0.14 : 1}
                  style={{ cursor: 'grab', transition: 'opacity .25s' }}
                  onPointerDown={(e) => onPointerDown(e, n)}
                  onClick={() => onSelect?.(n.cell)}
                  onMouseEnter={(e) => { const p = toLocal(e); setHover({ cell: n.cell, x: p.x, y: p.y }); }}
                  onMouseMove={(e) => { const p = toLocal(e); setHover({ cell: n.cell, x: p.x, y: p.y }); }}
                  onMouseLeave={() => setHover(null)}
                >
                  <g transform={isHover ? 'scale(1.07)' : undefined} style={{ transition: 'transform .18s ease-out' }}>
                    {big && !dim && (
                      <circle r={n.r + 5} fill="none" stroke={bubbleStroke(n.cell.changePercent, scheme)} strokeWidth="1.5" opacity="0.45" />
                    )}
                    {/* 4D motion ribbon: fading trail of where it just was */}
                    {!dim && n.trail && n.trail.length > 1 && (
                      <polyline
                        points={n.trail.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
                        fill="none" stroke={bubbleStroke(n.cell.changePercent, scheme)}
                        strokeWidth={Math.max(2, n.r * 0.22)} strokeLinecap="round" strokeLinejoin="round" opacity="0.16"
                      />
                    )}
                    {/* expanding signal pulse on big movers */}
                    {pulse >= 0 && (
                      <circle r={n.r + 4 + pulse * 22} fill="none" stroke={bubbleStroke(n.cell.changePercent, scheme)} strokeWidth="2" opacity={0.5 * (1 - pulse)} />
                    )}
                    {/* grounded contact shadow for HD depth layering */}
                    <ellipse cx={0} cy={n.r * 0.96} rx={n.r * 0.72} ry={Math.max(2.5, n.r * 0.1)} fill="rgba(0,0,0,0.35)" />
                    {/* sphere body */}
                    <circle r={n.r} fill={bubbleFill(n.cell.changePercent, scheme)} />
                    <circle r={n.r} fill="url(#bbShade)" />
                    {/* bounced floor light */}
                    <ellipse cx={0} cy={n.r * 0.58} rx={n.r * 0.52} ry={n.r * 0.15} fill="rgba(255,255,255,0.10)" />
                    {/* glossy highlight */}
                    <ellipse cx={-n.r * 0.33} cy={-n.r * 0.42} rx={n.r * 0.24} ry={n.r * 0.13} fill="url(#bbGloss)" opacity="0.32" transform={`rotate(-18)`} />
                    {/* secondary sparkle dot for HD glass feel */}
                    <circle cx={-n.r * 0.22} cy={-n.r * 0.55} r={Math.max(1.2, n.r * 0.045)} fill="rgba(255,255,255,0.85)" />
                    {/* rim light crescent: bright arc on the lit side */}
                    <circle
                      r={n.r - 1} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5"
                      strokeDasharray={`${n.r * 1.1} ${n.r * 5.2}`} strokeLinecap="round" transform="rotate(-58)"
                    />
                    {/* rim */}
                    <circle r={n.r} fill="none" stroke={bubbleStroke(n.cell.changePercent, scheme)} strokeWidth="2" />
                    {(() => {
                      const sym = n.cell.symbol.replace('USD', '');
                      const pctStr = `${n.cell.changePercent >= 0 ? '+' : ''}${n.cell.changePercent}%`;
                      // Largest size that fits inside the bubble (80% of diameter).
                      // Floor of 8px keeps every visible label clearly readable.
                      const fit = (text, max, min = 8) => {
                        const s = Math.min(max, (n.r * 1.6) / (Math.max(text.length, 1) * 0.6));
                        return s >= min ? s : 0;
                      };
                      const FS = "Sora, 'Space Grotesk', sans-serif";
                      const FN = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
                      const outline = { pointerEvents: 'none', stroke: scheme.bubbleOutline, strokeWidth: 2, paintOrder: 'stroke' };
                      if (singleLine) {
                        const full = `${sym} ${pctStr}`;
                        let oneText = full, oneSize = fit(full, 11.5);
                        if (!oneSize) { oneText = pctStr; oneSize = fit(pctStr, 11); }
                        if (!oneSize) return null;
                        return (
                          <text textAnchor="middle" dy={3.5} fill={labelColor} fontSize={oneSize} fontWeight="800" fontFamily={FS} letterSpacing="0.3" style={outline}>
                            {oneText}
                          </text>
                        );
                      }
                      const symSize = showSymbol ? fit(sym, fontSize) : 0;
                      const pctSizeF = fit(pctStr, pctSize);
                      if (!pctSizeF) return null;
                      return (
                        <>
                          {symSize > 0 && (
                          <text textAnchor="middle" dy={-5} fill={labelColor} fontSize={symSize} fontWeight="800" fontFamily={FS} letterSpacing="0.3" style={outline}>
                            {sym}
                          </text>
                          )}
                          <text textAnchor="middle" dy={symSize > 0 ? symSize + 6 : 3.5} fill={labelColor} fontSize={pctSizeF} fontWeight="700" fontFamily={FN} letterSpacing="0" opacity="0.95" style={outline}>
                            {pctStr}
                          </text>
                        </>
                      );
                    })()}
                  </g>
                </g>
              );
            })}
          </svg>
        )}
        {/* Hover tooltip */}
        {hover && (
          <div
            className="pointer-events-none absolute z-10 min-w-[160px] max-w-[calc(100%-16px)] rounded-xl border border-[#d4af37]/25 bg-[#0d0d12]/95 p-3 shadow-xl backdrop-blur"
            style={{ left: Math.min(Math.max(hover.x + 16, 8), Math.max(8, size.w - 188)), top: Math.max(Math.min(hover.y - 20, size.h - 120), 8) }}
          >
            <div className="font-mono text-sm font-bold text-[#f5f5f7]">{txt(hover.cell.symbol, '').replace('USD', '')} <span className="font-normal text-[#8e8e93]">· {txt(hover.cell.name, '')}{txt(hover.cell.market, '') ? ` · ${txt(hover.cell.market, '')}` : ''}</span></div>
            <div className="mt-1 font-mono text-xs text-[#c7c7cc]">${fmtPrice(numOrNull(hover.cell.price) ?? undefined)}</div>
            <div className={`font-mono text-xs font-semibold ${(numOrNull(hover.cell.changePercent) ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {(() => { const c = numOrNull(hover.cell.changePercent); return c == null ? `— · ${period}` : `${c >= 0 ? '+' : ''}${c}% · ${period}`; })()}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[#8e8e93]">{type === 'crypto' ? 'Vol 24h' : 'Activity'}: {fmtVol(numOrNull(hover.cell.quoteVolume) ?? undefined)}</div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-white/5 bg-black/20 px-3 py-2 text-[11px] text-[#8e8e93]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.8)]" style={{ background: `rgb(${scheme.up})` }} />{t('hm.up', null, 'Up')}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ background: `rgb(${scheme.down})` }} />{t('hm.down', null, 'Down')}</span>
        <span className="ml-auto">{t('hm.legendSize', null, 'Size = move (or volume in Volume mode) · brighter = bigger move · ribbons = motion trail · drag to move')}</span>
      </div>
    </div>
  );
}
