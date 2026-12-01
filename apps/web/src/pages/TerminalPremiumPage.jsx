// TradingBible Terminal™ Premium — desk design.
// One workstation, three zones: slim command strip with desk switcher,
// left instrument rail (watchlist · account · risk), center stage with
// floating toolbar, full-width data dock. Black/gold identity kept.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  CandlestickChart, Layers, Grid2x2, ListOrdered,
  Bell, CircleDot, Save, Tv, Camera, Plus, X, ArrowUpRight,
  Square, Columns2, ChevronDown, Newspaper, Gauge, Share2,
  PanelLeft, PanelRight, PanelBottom, SlidersHorizontal,
} from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { Card } from '@/components/ui-kit';
import { IosIcon } from '@/components/IosIcon';
import { useQuotes } from '@/hooks/useQuotes';
import { useTrades } from '@/hooks/useTrades';
import { useAuth } from '@/hooks/useAuth';
import { useIsPhone } from '@/hooks/use-mobile';
import pb from '@/lib/pocketbaseClient';
import { API_SERVER_URL } from '@/lib/apiServerClient';
import { useWatchlists } from '@/hooks/useWatchlists';
import { ALL_SYMBOLS } from '@/lib/symbols';
import SymbolSearchPicker from '@/components/SymbolSearchPicker';
import { TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { numOrNull } from '@/lib/safeRender';
import { brandLogo } from '@/lib/brand';
import { TIMEFRAMES } from '@/lib/chartTimeframes';
import TradingBibleTerminal, { TBChart, TBOrderflow, TBFootprint, TBHeatmap, TBNews, TBIndicators, Attribution, hasFeature } from '@/terminal/TradingBibleTerminal';
import { usePremiumWorkspace } from '@/terminal/premiumStore';
import AccountPanel from '@/terminal/panels/AccountPanel';
import RiskPanel from '@/terminal/panels/RiskPanel';
import DomPanel from '@/terminal/panels/DomPanel';
import BottomDock from '@/terminal/panels/BottomDock';
import CommandPalette from '@/terminal/panels/CommandPalette';
import PromptDialog from '@/components/PromptDialog';
import TerminalHeaderTools from '@/terminal/focus/TerminalHeaderTools';

const CENTER_TABS = [
  { id: 'chart', label: 'Chart', icon: CandlestickChart, feature: 'charts' },
  { id: 'orderflow', label: 'Order Flow', icon: Layers, feature: 'orderflow' },
  { id: 'footprint', label: 'Footprint', icon: Grid2x2, feature: 'footprint' },
  { id: 'heatmap', label: 'Heatmap', icon: Grid2x2, feature: 'heatmap' },
  { id: 'dom', label: 'DOM', icon: ListOrdered, feature: 'dom' },
  { id: 'indicators', label: 'Indicators', icon: Gauge, feature: 'indicators' },
  { id: 'news', label: 'News', icon: Newspaper, feature: 'news' },
];

const TFS = ['1m', '5m', '15m', '1h', '4h', '1d'];
const fmtPx = (n) => { const v = typeof n === 'number' ? n : Number(n); return n == null || !Number.isFinite(v) ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: 5 }); };

// Deep links from the focused pages land here with ?symbol=XXX.
const FULL_VIEW = {
  orderflow: () => '/app/orderflow',
  footprint: () => '/app/orderflow',
  heatmap: () => '/app/heatmaps',
  dom: () => '/app/orderflow',
  indicators: (symbol) => `/app/indicators?symbol=${encodeURIComponent(symbol)}`,
  news: () => '/tv',
};

// Multi-chart desk layouts.
const CHART_LAYOUTS = [
  { id: 'single', icon: Square },
  { id: 'split', icon: Columns2 },
  { id: 'quad', icon: Grid2x2 },
];
const QUAD_DEFAULTS = [
  { symbol: 'BTCUSD', tf: '1h' },
  { symbol: 'ETHUSD', tf: '1h' },
  { symbol: 'XAUUSD', tf: '4h' },
  { symbol: 'EURUSD', tf: '1h' },
];

// iOS-style coin tiles for the instrument list: each asset gets its own
// solid brand color + glyph, like a finance app. Unknown symbols fall back
// to a hashed Apple-palette tile with their initials.
const COIN_TILE = {
  BTC: ['#F7931A', '₿', '#fff'], ETH: ['#627EEA', 'Ξ', '#fff'], SOL: ['#9945FF', '◎', '#fff'],
  XRP: ['#00AAE4', '✕', '#fff'], DOGE: ['#C2A633', 'Ð', '#fff'], ADA: ['#0033AD', '₳', '#fff'],
  AVAX: ['#E84142', '▲', '#fff'], LINK: ['#2A5ADA', '⬡', '#fff'], DOT: ['#E6007A', '●', '#fff'],
  LTC: ['#345D9D', 'Ł', '#fff'], BNB: ['#F0B90B', '◆', '#3a2f00'], ATOM: ['#2E3148', '⚛', '#fff'],
  NEAR: ['#00C08B', 'Ⓝ', '#fff'], XLM: ['#08B5E5', '✳', '#fff'],
  XAU: ['#D4AF37', 'Au', '#3a2f00'], XAG: ['#8E8E93', 'Ag', '#fff'], XPT: ['#8E8E93', 'Pt', '#fff'],
  XPD: ['#8E8E93', 'Pd', '#fff'], EUR: ['#0A84FF', '€', '#fff'], GBP: ['#BF5AF2', '£', '#fff'],
  JPY: ['#FF453A', '¥', '#fff'], USD: ['#30D158', '$', '#fff'], CHF: ['#FF375F', '₣', '#fff'],
  CAD: ['#64D2FF', '$', '#fff'], AUD: ['#0A84FF', '$', '#fff'], NZD: ['#5E5CE6', '$', '#fff'],
  WTI: ['#1C1C1E', '◼', '#fff'], OIL: ['#1C1C1E', '◼', '#fff'],
};
const TILE_FALLBACK = ['#0A84FF', '#BF5AF2', '#FF9F0A', '#30D158', '#64D2FF', '#FF375F', '#5E5CE6', '#AC8E68'];
function baseOf(sym) {
  return String(sym || '').toUpperCase().replace(/(USDT|USD|EUR|GBP|JPY|CHF|CAD|AUD|NZD)$/, '') || String(sym || '').toUpperCase();
}
function tileInk(bg, preferred = '#ffffff') {
  const raw = String(bg || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return preferred;
  const channels = raw.match(/../g).map((part) => parseInt(part, 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  if (contrast(luminance, 1) >= 4.5) return '#ffffff';
  if (contrast(luminance, 0) >= 4.5) return '#0a0a0f';
  return preferred;
}
function tileOf(sym) {
  const b = baseOf(sym);
  if (COIN_TILE[b]) { const [bg, g, fg] = COIN_TILE[b]; return { bg, g, fg: tileInk(bg, fg) }; }
  let h = 0;
  for (const c of b) h = (h * 31 + c.charCodeAt(0)) % 997;
  const bg = TILE_FALLBACK[h % TILE_FALLBACK.length];
  return { bg, g: b.slice(0, 2) || '·', fg: tileInk(bg) };
}
function glyphOf(sym) {
  return tileOf(sym).g;
}
function nameOf(sym) {
  return ALL_SYMBOLS.find((x) => x.symbol === String(sym || '').toUpperCase())?.name || '';
}

function SectionTitle({ children, right }) {
  return (
    <div className="mb-2.5 flex min-w-0 items-center gap-2">
      <span className="h-4 w-[3px] shrink-0 rounded-full bg-gradient-to-b from-[#4da3ff] to-[#0a84ff]" aria-hidden />
      <span className="term-label term-faint min-w-0 flex-1 truncate">{children}</span>
      {right}
    </div>
  );
}

export default function TerminalPremiumPage() {
  const { user } = useAuth();
  const isPhone = useIsPhone();
  const stageRef = useRef(null);
  const { workspace, patch, versions, saveVersion, restoreVersion, loadPreset, cloudStatus } = usePremiumWorkspace({ autosave: true, restoreWorkspace: true });
  const { symbol, timeframe, chartType, centerTab, watchlist, features } = workspace;
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const viewParam = (params.get('view') || '').toLowerCase();
  const wantsFullscreen = params.get('fullscreen') === '1'
    || (params.get('desk') !== '1' && (!viewParam || viewParam === 'chart' || viewParam === 'replay'));
  // A deep link such as ?view=replay opens the chart and asks it to enter
  // replay mode. The location key makes a second navigation a fresh signal.
  const replaySignal = viewParam === 'replay' ? `${location.key}:replay` : 0;
  const [focusNonce, setFocusNonce] = useState(0);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [chartLayout, setChartLayoutState] = useState(() => (
    ['single', 'split', 'quad'].includes(workspace.chartLayout) ? workspace.chartLayout : 'single'
  )); // single | split | quad
  const setChartLayout = useCallback((next) => {
    if (!['single', 'split', 'quad'].includes(next)) return;
    setChartLayoutState(next);
    patch({ chartLayout: next });
  }, [patch]);
  const [panes, setPanes] = useState(() => (
    Array.isArray(workspace.panes) && workspace.panes.length === 4 ? workspace.panes : QUAD_DEFAULTS
  ));
  const setPane = (i, patchPane) => setPanes((ps) => ps.map((pn, j) => (j === i ? { ...pn, ...patchPane } : pn)));
  useEffect(() => { patch({ panes }); }, [panes, patch]);
  const splitPanes = [{ symbol, tf: timeframe }, panes[1] || QUAD_DEFAULTS[1]];
  const quadPanes = panes.slice(0, 4);
  // The immersive deck renders the same panes as the desk layout. Pane 0 is
  // always the active market so the top quote, symbol picker and the first
  // chart stay in sync; panes 1-3 keep their own saved symbols/timeframes.
  const focusPanes = chartLayout === 'quad'
    ? [{ symbol, tf: timeframe }, ...panes.slice(1, 4)]
    : chartLayout === 'split'
      ? [{ symbol, tf: timeframe }, panes[1] || QUAD_DEFAULTS[1]]
      : [];
  const changeFocusPane = (index, next) => {
    if (index === 0) {
      const update = {};
      if (next.symbol) update.symbol = next.symbol;
      if (next.tf) update.timeframe = next.tf;
      if (Object.keys(update).length) patch(update);
      return;
    }
    const update = {};
    if (next.symbol) update.symbol = next.symbol;
    if (next.tf) update.tf = next.tf;
    if (Object.keys(update).length) setPane(index, update);
  };
  const [verOpen, setVerOpen] = useState(false);
  const [saveVerOpen, setSaveVerOpen] = useState(false);
  const [watchlistOpen, setWatchlistOpen] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth >= 1024));
  // Both desk sidebars belong on a desktop terminal. From 1024px they stay
  // inline; below that they become drawers so the chart keeps the viewport.
  const [ticketOpen, setTicketOpen] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth >= 1024));
  // The fullscreen desk has its own active view so switching tabs never
  // unmounts the chart (and never leaves the immersive URL).
  const [focusTab, setFocusTab] = useState('chart');
  const [dataOpen, setDataOpen] = useState(false);
  const [panelMenuOpen, setPanelMenuOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  const log = (m) => setLogs((l) => [...l, `${new Date().toLocaleTimeString()} ${m}`].slice(-50));

  // One list system for the terminal family: the rail mirrors the user's
  // default named watchlist (managed on /app/watchlists) when signed in
  // with a non-empty list; otherwise the local workspace list.
  const { lists, addSymbol, removeSymbol } = useWatchlists();
  const managedList = lists.find((l) => l.isDefault) || lists[0] || null;
  const normSym = (x) => (typeof x === 'string' ? x : x?.symbol ?? '').toString().trim().toUpperCase();
  const managedSyms = (Array.isArray(managedList?.symbols) ? managedList.symbols : []).map(normSym).filter(Boolean);
  const localSyms = (Array.isArray(watchlist) ? watchlist : []).map(normSym).filter(Boolean);
  const stripSyms = managedSyms.length ? managedSyms : localSyms;
  const addToStrip = (ns) => {
    const s = String(ns || '').toUpperCase();
    if (!s) return;
    if (managedSyms.length && managedList) {
      if (!managedSyms.includes(s)) { addSymbol(managedList.id, s).catch(() => {}); patch({ symbol: s }); }
      else patch({ symbol: s });
    } else if (!watchlist.includes(s)) {
      patch({ watchlist: [...watchlist, s], symbol: s });
    } else patch({ symbol: s });
  };
  const removeFromStrip = (s) => {
    if (managedSyms.length && managedList) {
      removeSymbol(managedList.id, s).catch(() => {});
      if (s === symbol && managedSyms.length > 1) patch({ symbol: managedSyms.find((x) => x !== s) });
    } else if (watchlist.length > 1) {
      patch({ watchlist: watchlist.filter((x) => x !== s), ...(s === symbol ? { symbol: watchlist.find((x) => x !== s) } : {}) });
    }
  };

  // Deep links (?view=…&symbol=…) from the sidebar and sibling pages.
  // Param-reactive (not once-on-mount) so sidebar links switch views even
  // when already on Terminal Pro; in-page tab clicks never touch the URL,
  // so the workspace is never fought.
  const symParam = (params.get('symbol') || '').toUpperCase();
  useEffect(() => {
    if (viewParam === 'replay') {
      if (centerTab !== 'chart') patch({ centerTab: 'chart' });
      return;
    }
    const valid = ['chart', 'orderflow', 'footprint', 'heatmap', 'dom', 'indicators', 'news'];
    const feat = viewParam === 'chart' ? 'charts' : viewParam;
    if (valid.includes(viewParam) && viewParam !== centerTab && hasFeature(features, feat)) {
      patch({ centerTab: viewParam });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewParam]);
  useEffect(() => {
    if (symParam && symParam !== symbol && ALL_SYMBOLS.some((x) => x.symbol === symParam)) patch({ symbol: symParam });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symParam]);

  // Opening Terminal from the app navigation is the immersive chart. The
  // request lives in the URL so refresh and shared links keep working, while
  // the nonce lets a second nav click restore fullscreen after an exit.
  useEffect(() => {
    const focus = () => setFocusNonce((value) => value + 1);
    window.addEventListener('tb:terminal-focus', focus);
    return () => window.removeEventListener('tb:terminal-focus', focus);
  }, []);
  useEffect(() => {
    if (!wantsFullscreen) return;
    if (centerTab !== 'chart') patch({ centerTab: 'chart' });
    // Phones keep the immersive deck to one chart; split/quad are desk
    // layouts that need the wider command surface. Desktops stay in
    // fullscreen when the trader changes layout.
    if (isPhone && chartLayout !== 'single') setChartLayout('single');
    setFocusTab('chart');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsFullscreen, location.key, focusNonce]);
  const fullscreenSignal = wantsFullscreen ? `${location.key}:${focusNonce}` : '';
  // Layout is a workspace control, not a route change. Changing it must not
  // tear down the immersive deck or send the trader back to the desk page.
  const handleChartLayoutChange = useCallback((next) => {
    setChartLayout(next);
  }, [setChartLayout]);
  const exitFullscreen = useCallback(() => {
    const next = new URLSearchParams(params);
    if (next.get('desk') === '1' && !next.has('fullscreen')) return;
    next.delete('fullscreen');
    next.set('desk', '1');
    setParams(next, { replace: true });
  }, [params, setParams]);
  // Leaving the immersive desk returns to the same tab on the dashboard.
  const handleFullscreenExit = useCallback(() => {
    const tab = focusTab;
    exitFullscreen();
    if (tab !== 'chart') {
      patch({ centerTab: tab });
      setFocusTab('chart');
    }
  }, [exitFullscreen, focusTab, patch]);

  // Phone chart: measure the space between the stage and the fixed dock. The
  // old viewport-minus-300 guess let the chart run under the tab bar; this
  // keeps the whole chart visible above the nav without scrolling the page.
  useEffect(() => {
    if (!isPhone || centerTab !== 'chart' || chartLayout !== 'single') return undefined;
    const update = () => {
      const el = stageRef.current;
      if (!el) return;
      const dock = document.querySelector('.ex-mobile-dock');
      const top = el.getBoundingClientRect().top;
      const bottom = dock ? dock.getBoundingClientRect().top : window.innerHeight - 62;
      el.style.setProperty('--term-stage-h', `${Math.max(360, Math.round(bottom - top - 8))}px`);
    };
    update();
    const timer = window.setTimeout(update, 350);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [isPhone, centerTab, chartLayout]);

  const quoteSyms = [...new Set([...stripSyms, symbol, ...panes.map((pane) => pane.symbol)].filter(Boolean))];
  const { quotes, status } = useQuotes(quoteSyms, { refreshMs: 15000 });
  const { trades } = useTrades();
  const live = quotes[symbol];
  const price = typeof live?.price === 'number' ? live.price : null;
  const liveChg = numOrNull(live?.changePercent);
  const up = (liveChg ?? 0) >= 0;

  // ── Challenge↔chart binding: trade the chart symbol on a challenge
  // paper account at the live quote. Challenge attempts own
  // paper_accounts named `challenge:{attemptId}` (see challenges.js buy).
  const [paperAccounts, setPaperAccounts] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [tradeAccountId, setTradeAccountId] = useState('');
  const [tradeQty, setTradeQty] = useState('0.10');
  const [tradeBusy, setTradeBusy] = useState('');
  const [tradeMsg, setTradeMsg] = useState('');
  useEffect(() => {
    if (!user?.id || !pb.authStore.token) return;
    const h = { Authorization: `Bearer ${pb.authStore.token}` };
    fetch(`${API_SERVER_URL}/paper/accounts`, { headers: h }).then((r) => r.json()).then((d) => {
      const accs = d.accounts || [];
      setPaperAccounts(accs);
      const chal = accs.filter((a) => String(a.name || '').startsWith('challenge:'));
      if (!tradeAccountId && chal.length) setTradeAccountId(chal[0].id);
      else if (!tradeAccountId && accs.length) setTradeAccountId(accs[0].id);
    }).catch(() => {});
    fetch(`${API_SERVER_URL}/challenges/my`, { headers: h }).then((r) => r.json()).then((d) => setAttempts(d.attempts || [])).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  const challengeAccounts = paperAccounts.filter((a) => String(a.name || '').startsWith('challenge:'));
  const activeAttempt = attempts.find((a) => a.status === 'active');

  const placeChartTrade = async (side, qtyOverride) => {
    const qty = Number(qtyOverride ?? tradeQty);
    if (qtyOverride != null) setTradeQty(String(qtyOverride));
    if (!tradeAccountId) { setTradeMsg('Pick an account first.'); return; }
    if (!(qty > 0)) { setTradeMsg('Qty must be > 0.'); return; }
    if (price == null) { setTradeMsg('Waiting for live quote…'); return; }
    setTradeBusy(side);
    setTradeMsg('');
    try {
      const res = await fetch(`${API_SERVER_URL}/paper/trade`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${pb.authStore.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: tradeAccountId, symbol, side, qty, price }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'trade failed');
      const msg = `${side.toUpperCase()} ${qty} ${symbol} @ ${price}${data?.trade ? '' : ''} — counts for challenge`;
      setTradeMsg(msg);
      log(msg);
    } catch (e) {
      setTradeMsg(e.message);
      log(`trade failed: ${e.message}`);
    } finally {
      setTradeBusy('');
    }
  };

  const paperOrder = (o) => {
    // DOM ladder: map buy/sell → long/short, fill at ladder price on the
    // selected challenge/paper account (server verifies vs live ±3%).
    const side = String(o.side || '').toLowerCase() === 'sell' || String(o.side || '').toLowerCase() === 'short' ? 'short' : 'long';
    const qty = Number(o.qty) || Number(tradeQty) || 0;
    const px = Number(o.price);
    if (!tradeAccountId || !(qty > 0) || !(px > 0)) { log(`paper ${o.side} ${o.qty} ${o.symbol} @ ${o.price} (simulated — pick account)`); return; }
    (async () => {
      try {
        const res = await fetch(`${API_SERVER_URL}/paper/trade`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${pb.authStore.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ accountId: tradeAccountId, symbol: o.symbol || symbol, side, qty, price: px }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'trade failed');
        log(`paper ${side} ${qty} ${o.symbol || symbol} @ ${px} — challenge fill`);
      } catch (e) {
        log(`trade failed: ${e.message} (logged only)`);
      }
    })();
  };

  // ⌘K / Ctrl+K command palette, Esc closes overlays.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen((o) => !o); }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Share the terminal view: native share sheet where available, otherwise
  // copy the link (deep link carries symbol + view).
  const shareView = async () => {
    const url = `${window.location.origin}/app/terminal?symbol=${encodeURIComponent(symbol)}&view=${encodeURIComponent(centerTab)}`;
    const text = `TradingBible Terminal — ${symbol} ${timeframe}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'TradingBible Terminal', text, url }); log('view shared'); return; }
      throw new Error('no-native-share');
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        log('share link copied');
      } catch { log('share failed'); }
    }
  };

  const [snapFlash, setSnapFlash] = useState(false);
  const [snapBusy, setSnapBusy] = useState(false);
  const pageRef = useRef(null);
  // Display name: first + last name only (both compulsory at signup and
  // on profile save — never the username).
  const traderName = ([user?.first_name, user?.last_name].filter(Boolean).join(' ').trim());

  const snapJournal = async () => {
    // 1) Journal record (chart state + levels + account) — always saved.
    try {
      const snaps = JSON.parse(localStorage.getItem('tb:trade-snapshots:v1') || '[]');
      snaps.unshift({ id: `${Date.now()}`, symbol, timeframe, price, at: new Date().toISOString(), by: user?.id || 'anon' });
      localStorage.setItem('tb:trade-snapshots:v1', JSON.stringify(snaps.slice(0, 50)));
      log(`journal snapshot captured @ ${price ?? '—'}`);
    } catch { /* ignore */ }
    // 2) Full-page PNG export (unbranded screenshot).
    if (!pageRef.current) return;
    setSnapBusy(true);
    try {
      const { toPng } = await import('html-to-image');
      const dark = !document.documentElement.classList.contains('light');
      const dataUrl = await toPng(pageRef.current, {
        cacheBust: true,
        pixelRatio: 1,
        backgroundColor: dark ? '#0a0a0f' : '#f2efe7',
      });
      const a = document.createElement('a');
      a.download = `tradingbible-${symbol}-${timeframe}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '')}.png`;
      a.href = dataUrl;
      a.click();
      setSnapFlash(true);
      setTimeout(() => setSnapFlash(false), 1800);
      log('page PNG downloaded');
    } catch (e) {
      log('PNG export failed — journal record kept');
    } finally {
      setSnapBusy(false);
    }
  };

  const visibleTabs = useMemo(() => CENTER_TABS.filter((t) => hasFeature(features, t.feature)), [features]);

  // Replay is no longer a desk tab; it lives on the chart. Migrate any
  // workspace restored with the old tab so the stage never opens blank.
  useEffect(() => {
    if (centerTab === 'replay') patch({ centerTab: 'chart' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerTab]);

  // Floating-cluster controls per view: symbol picker only where the view
  // follows the symbol, timeframe pills only where they refetch anything,
  // snapshot + share alone everywhere else (heatmap, news).
  const SYMBOL_TABS = ['chart', 'orderflow', 'footprint', 'dom', 'indicators'];
  const TF_TABS = ['chart', 'indicators'];
  const needsSymbol = SYMBOL_TABS.includes(centerTab);
  const needsTF = TF_TABS.includes(centerTab);
  const bareCluster = !needsSymbol && !needsTF;
  const deskColumns = ticketOpen
    ? (watchlistOpen
      ? 'lg:grid-cols-[13.5rem_minmax(0,1fr)_15.5rem] xl:grid-cols-[15rem_minmax(0,1fr)_17rem]'
      : 'lg:grid-cols-[minmax(0,1fr)_15.5rem] xl:grid-cols-[minmax(0,1fr)_17rem]')
    : (watchlistOpen
      ? 'lg:grid-cols-[13.5rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]'
      : 'lg:grid-cols-[minmax(0,1fr)]');

  // Shared state for the fullscreen Terminal 2.0 rail. The chart owns the
  // presentation; the page owns the watchlist and paper-account actions.
  const focusDesk = {
    symbol,
    watchlist: stripSyms.map((s) => ({
      symbol: s,
      name: nameOf(s) || baseOf(s),
      price: quotes[s]?.price,
      change: numOrNull(quotes[s]?.changePercent),
    })),
    accounts: paperAccounts,
    accountId: tradeAccountId,
    onAccountChange: setTradeAccountId,
    onTrade: (side, qty) => placeChartTrade(side, qty),
    onPaperOrder: paperOrder,
    onSaveLayout: () => saveVersion('Chart layout', { chartLayout, panes }),
    busy: tradeBusy,
    message: tradeMsg,
    qty: tradeQty,
    positions: trades.filter((trade) => !trade.closedAt && !trade.exit),
    onAddSymbol: addToStrip,
    manageHref: '/app/watchlists',
    workspace: cloudStatus,
    challenge: activeAttempt ? String(activeAttempt.product_name || activeAttempt.product_key || '') : '',
    onOpenData: () => setDataOpen(true),
  };

  // The same desk panels run in the dashboard stage and in the fullscreen
  // tab strip. `inFocus` lets the focus shell own scrolling while the
  // dashboard stage keeps its own scroll area.
  const renderDeskPanel = (tab, inFocus = false) => {
    // The fullscreen stage is a fixed-height desk: let each panel own the
    // free space instead of leaving a half-empty card floating at the top.
    const wrap = inFocus ? 'flex h-full min-h-0 flex-col p-2' : 'h-full min-h-0 overflow-y-auto p-2';
    if (tab === 'orderflow' && hasFeature(features, 'orderflow')) {
      return <div className={wrap}><TBOrderflow fill={inFocus} symbol={symbol} onSymbolChange={(s) => { patch({ symbol: s }); log(`symbol → ${s}`); }} /></div>;
    }
    if (tab === 'footprint' && hasFeature(features, 'footprint')) {
      return <div className={wrap}><TBFootprint fill={inFocus} symbol={symbol} onSymbolChange={(s) => { patch({ symbol: s }); log(`symbol → ${s}`); }} /></div>;
    }
    if (tab === 'heatmap' && hasFeature(features, 'heatmap')) {
      return (
        <div className={wrap}>
          <TBHeatmap
            fill={inFocus}
            category={workspace.heatmap.category}
            period={workspace.heatmap.period}
            onSelect={(s) => patch({ symbol: typeof s === 'string' ? s : s?.symbol })}
          />
        </div>
      );
    }
    if (tab === 'dom' && hasFeature(features, 'dom')) {
      return <div className={wrap}><DomPanel fill={inFocus} symbol={symbol} price={price} onPaperOrder={paperOrder} /></div>;
    }
    if (tab === 'indicators' && hasFeature(features, 'indicators')) {
      return <div className={wrap}><TBIndicators fill={inFocus} symbol={symbol} timeframe={timeframe} /></div>;
    }
    if (tab === 'news' && hasFeature(features, 'news')) {
      return <div className={wrap}><TBNews fill={inFocus} symbol={symbol} /></div>;
    }
    return null;
  };

  return (
    <AppLayout title="Terminal Pro">
      <TradingBibleTerminal symbol={symbol} account={{ id: workspace.risk.accountId }} features={features} autosave restoreWorkspace>
        <div ref={pageRef} className="tb-page tb-term tb-term--fixed">
          {/* ── Desk command deck ─────────────────────────────────────── */}
          <header className="tb-desk-header">
            <div className="tb-desk-header__lead">
              <Link
                to="/app/terminal"
                aria-label="Open the TradingBible terminal"
                title="Open the TradingBible terminal"
                className="tb-desk-brand tb-header-logo"
              >
                <img
                  src={TRADINGBIBLE_LOGO}
                  alt="TradingBible"
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (!el.dataset.fb && brandLogo.urlRemote) { el.dataset.fb = '1'; el.src = brandLogo.urlRemote; } else { el.style.display = 'none'; }
                  }}
                />
              </Link>
              <div className="tb-desk-header__title">
                <span className="tb-desk-kicker">TRADINGBIBLE <b>/ TERMINAL PRO</b></span>
                <strong>{traderName || 'Trader desk'}</strong>
              </div>
            </div>

            <div className="tb-desk-header__quote">
              <SymbolSearchPicker
                value={symbol}
                onChange={(s) => { patch({ symbol: s }); log(`symbol → ${s}`); }}
                buttonClassName="tb-desk-symbol"
              />
              <div className="tb-desk-price">
                <strong>{fmtPx(price)}</strong>
                <span className={up ? 'is-up' : 'is-down'}>
                  {liveChg != null ? `${up ? '▲' : '▼'} ${up ? '+' : ''}${liveChg.toFixed(2)}%` : '—'}
                </span>
              </div>
              {live?.source === 'close' ? (
                <span className="tb-desk-pill is-closed" title="Market closed — frozen at the last close">
                  <CircleDot aria-hidden /> CLOSED
                </span>
              ) : (
                <span className={`tb-desk-pill ${status === 'live' ? 'is-live' : ''}`}>
                  <CircleDot aria-hidden /> {status === 'live' ? 'LIVE' : String(status || 'feed').toUpperCase()}
                </span>
              )}
              {live?.source === 'synthetic' && <span className="tb-desk-pill is-sim" title="Simulated price — no live feed for this symbol yet">SIM</span>}
            </div>

            <div className="tb-desk-header__actions">
              <button
                type="button"
                onClick={() => setWatchlistOpen((open) => !open)}
                aria-label={watchlistOpen ? 'Hide watchlist rail' : 'Show watchlist rail'}
                aria-pressed={watchlistOpen}
                className={`tb-desk-action ${watchlistOpen ? 'is-on' : ''}`}
              >
                <PanelLeft aria-hidden /> <span>Markets</span>
              </button>
              <button
                type="button"
                onClick={() => setTicketOpen((open) => !open)}
                aria-label={ticketOpen ? 'Hide order ticket' : 'Show order ticket'}
                aria-pressed={ticketOpen}
                className={`tb-desk-action ${ticketOpen ? 'is-on' : ''}`}
              >
                <PanelRight aria-hidden /> <span>Trade</span>
              </button>
              <button
                type="button"
                onClick={() => setDataOpen((open) => !open)}
                aria-label={dataOpen ? 'Hide market data' : 'Show market data'}
                aria-pressed={dataOpen}
                className={`tb-desk-action ${dataOpen ? 'is-on' : ''}`}
              >
                <PanelBottom aria-hidden /> <span>Data</span>
              </button>
              <button type="button" onClick={() => setCmdOpen(true)} className="tb-desk-action tb-desk-action--command" title="Command palette">
                <kbd>⌘K</kbd><span>Command</span>
              </button>
              <Link to="/app/alerts" aria-label="Alerts" className="tb-desk-action tb-desk-action--icon">
                <Bell aria-hidden />
              </Link>
              <button
                type="button"
                onClick={() => setPanelMenuOpen((open) => !open)}
                aria-label="Terminal panels"
                aria-expanded={panelMenuOpen}
                className={`tb-desk-action tb-desk-action--icon tb-desk-menu-btn ${panelMenuOpen ? 'is-on' : ''}`}
              >
                <SlidersHorizontal aria-hidden />
              </button>
              <span className="tb-desk-header__divider" aria-hidden />
              <TerminalHeaderTools className="tb-desk-account" />
            </div>

            {panelMenuOpen && <button type="button" aria-label="Close terminal panels menu" onClick={() => setPanelMenuOpen(false)} className="tb-desk-menu-backdrop" />}
            {panelMenuOpen && (
              <div className="tb-desk-menu">
                <span className="tb-desk-menu__eyebrow">DESK PANELS</span>
                <button type="button" onClick={() => { setWatchlistOpen(true); setPanelMenuOpen(false); }}><PanelLeft aria-hidden /> Markets & risk</button>
                <button type="button" onClick={() => { setTicketOpen(true); setPanelMenuOpen(false); }}><PanelRight aria-hidden /> Order ticket</button>
                <button type="button" onClick={() => { setDataOpen(true); setPanelMenuOpen(false); }}><PanelBottom aria-hidden /> Desk data</button>
              </div>
            )}
          </header>

          {/* ── Desk grid: rail + stage ── */}
          <div className={`tb-term__grid tb-desk-grid grid grid-cols-1 items-start gap-4 ${deskColumns}`}>
            {/* Left instrument rail — inline on wide desks, a drawer on phones/tablets. */}
            {watchlistOpen && (
            <div className="tb-term__rail tb-desk-rail tb-desk-rail--left grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="col-span-full flex items-center justify-between gap-2 lg:hidden">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]">Watchlist & risk</span>
                <button type="button" onClick={() => setWatchlistOpen(false)} aria-label="Close watchlist" className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]"><X className="h-4 w-4" /></button>
              </div>
              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle right={<Link to="/app/watchlists" className="shrink-0 text-[10px] font-semibold text-[#0a84ff] hover:underline">Manage</Link>}>
                  Watchlist · {managedList ? managedList.name : 'local'}
                </SectionTitle>
                <div className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
                  {stripSyms.map((s) => {
                    const q = quotes[s];
                    const qUp = (numOrNull(q?.changePercent) ?? 0) >= 0;
                    const active = s === symbol;
                    return (
                      <div key={s} className={`group flex min-w-0 items-center gap-0.5 rounded-xl border py-1 pl-1 pr-0.5 transition ${active ? 'border-[#0a84ff]/45 bg-[#0a84ff]/10' : 'border-white/8 bg-black/20 hover:border-[#0a84ff]/30'}`}>
                        <button onClick={() => patch({ symbol: s })} className="flex min-w-0 flex-1 items-center gap-2 px-0.5 py-0.5 text-left">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg font-mono text-xs font-extrabold shadow-[0_2px_8px_rgba(0,0,0,0.28)]" style={{ background: tileOf(s).bg, color: tileOf(s).fg }}>{glyphOf(s)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono text-[11px] font-bold leading-tight text-[#f5f5f7]">{s}</span>
                            <span className="block truncate text-[9px] leading-tight text-[#8e8e93]">{nameOf(s) || baseOf(s)}</span>
                          </span>
                          <span className="term-data min-w-[3.6rem] shrink-0 text-right">
                            <span className="block font-mono text-[11px] leading-tight text-[#f5f5f7]">{q ? fmtPx(q.price) : '—'}</span>
                            <span className={`mt-0.5 inline-block rounded-full px-1 py-px font-mono text-[9px] font-bold leading-tight ${qUp ? 'bg-emerald-400/10 text-emerald-400' : 'bg-red-400/10 text-red-400'}`}>{(() => { const c = numOrNull(q?.changePercent); return c == null ? '···' : `${c >= 0 ? '+' : ''}${c.toFixed(2)}%`; })()}</span>
                          </span>
                        </button>
                        {stripSyms.length > 1 && (
                          <button aria-label={`Remove ${s}`} onClick={() => removeFromStrip(s)} className="hidden shrink-0 rounded-md p-1 text-[#8e8e93] hover:text-red-400 group-hover:block">
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="min-w-0 flex-1"><SymbolSearchPicker value="Add pair…" onChange={addToStrip} buttonClassName="w-full justify-between !py-2 text-[#8e8e93]" /></div>
                </div>
                <p className="term-help term-faint mt-2">{cloudStatus === 'synced' ? 'Workspace saved ✓' : cloudStatus === 'syncing' ? 'Saving workspace…' : 'Workspace autosaves on this device'}</p>
              </Card>

              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle right={workspace.risk.accountId ? <span className="font-mono text-xs text-[#d4af37]">filtered</span> : null}>Account</SectionTitle>
                <AccountPanel accountId={workspace.risk.accountId} onSelect={(aid) => patch({ risk: { ...workspace.risk, accountId: aid } })} />
              </Card>

              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle>Risk</SectionTitle>
                <RiskPanel price={price} balance={0} />
              </Card>
            </div>
            )}

            {/* Center stage — first on phones so the chart fills the viewport */}
            <div className="tb-term__center tb-desk-center order-first min-w-0 space-y-4 lg:order-none">
              <Card className="tb-term__stage-card tb-desk-stage term-panel !p-3 sm:!p-4">
                <div className="tb-term-tabs" role="tablist" aria-label="Terminal views">
                  {visibleTabs.map((t) => (
                    <button key={t.id} role="tab" aria-selected={centerTab === t.id} onClick={() => patch({ centerTab: t.id })}
                      aria-label={t.label}
                      className={`tb-term-tab ${centerTab === t.id ? 'tb-term-tab--active' : ''}`}>
                      <IosIcon icon={t.icon} size="2xs" seed={t.id} /> <span className="tb-term-tab-label">{t.label}</span>
                    </button>
                  ))}
                </div>
                {/* Stage: fit the single chart above the dock on phones; natural
                    height for multi-panes and tool views. */}
                <div ref={stageRef} style={isPhone && centerTab === 'chart' && chartLayout === 'single' ? { height: 'var(--term-stage-h, 430px)' } : undefined} className={`tb-term-stage ${centerTab === 'chart' ? 'tb-term-stage--chart' : 'tb-term-stage--tool'} relative mt-3 overflow-hidden rounded-xl border border-white/8 bg-black/30 ${centerTab === 'chart' && chartLayout === 'single' ? 'h-[max(430px,min(640px,calc(100dvh_-_300px)))] sm:h-[max(560px,min(900px,calc(100dvh_-_250px)))]' : 'min-h-[380px] sm:min-h-[420px]'}`}>
                  {centerTab === 'chart' && chartLayout !== 'single' && (
                    <div className="flex items-center justify-between gap-2 border-b border-white/5 px-2 py-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8e8e93]">Chart layout</span>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => saveVersion('Chart layout', { chartLayout, panes })} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] font-semibold text-[#8e8e93] transition hover:text-[#f5f5f7]" aria-label="Save this layout">Save layout</button>
                        <div className="flex items-center gap-0.5 rounded-xl border border-white/10 p-0.5" role="group" aria-label="Chart layout">
                          {CHART_LAYOUTS.map((l) => (
                            <button key={l.id} title={`${l.id} layout`} onClick={() => setChartLayout(l.id)}
                              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${chartLayout === l.id ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
                              <l.icon className="h-3.5 w-3.5" /> <span className="capitalize">{l.id}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {centerTab === 'chart' && hasFeature(features, 'charts') && (
                    (chartLayout === 'single' || wantsFullscreen)
                      ? (
                        <div className="h-full p-1.5 sm:p-2">
                          <TBChart
                            symbol={symbol}
                            timeframe={timeframe}
                            chartType={chartType}
                            quote={live}
                            onSnapshot={snapJournal}
                            onShare={shareView}
                            onSymbolChange={(s) => { patch({ symbol: s }); log(`symbol → ${s}`); }}
                            onTimeframeChange={(tf) => { patch({ timeframe: tf }); log(`timeframe → ${tf}`); }}
                            onChartTypeChange={(ct) => { patch({ chartType: ct }); log(`chart type → ${ct}`); }}
                            replaySignal={replaySignal}
                            layout={chartLayout}
                            onLayoutChange={handleChartLayoutChange}
                            focusPanes={focusPanes}
                            onFocusPaneChange={changeFocusPane}
                            height="h-full"
                            hidePicker={false}
                            brandHref="/app/terminal"
                            compact={isPhone}
                            fullscreenSignal={fullscreenSignal}
                            onFullscreenExit={handleFullscreenExit}
                            desk={focusDesk}
                            deskTabs={visibleTabs}
                            deskTab={focusTab}
                            onDeskTabChange={(id) => { setFocusTab(id); log(`desk view → ${id}`); }}
                            deskPanel={focusTab !== 'chart' ? renderDeskPanel(focusTab, true) : null}
                          />
                        </div>
                      )
                      : (
                        <div className={`grid grid-cols-1 gap-2 p-2 ${chartLayout === 'quad' ? 'xl:grid-cols-2' : 'xl:grid-cols-2'}`}>
                          {(chartLayout === 'quad' ? quadPanes : splitPanes).map((pn, i) => (
                            <div key={i} className="min-w-0 rounded-lg border border-white/8 bg-black/40 p-2">
                              <div className="mb-1.5 flex items-center gap-1.5">
                                <div className="min-w-0 flex-1"><SymbolSearchPicker value={pn.symbol} onChange={(s) => setPane(i, { symbol: s })} buttonClassName="w-full justify-between !py-1 !text-[11px]" /></div>
                                <select value={pn.tf} onChange={(e) => setPane(i, { tf: e.target.value })} aria-label="Pane timeframe"
                                  className="rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-1.5 py-1 font-mono text-[11px] text-[#f5f5f7] outline-none">
                                  {TIMEFRAMES.map((tf) => <option key={tf} value={tf} className="bg-[#0f0f14]">{tf}</option>)}
                                </select>
                              </div>
                              <TBChart
                                symbol={pn.symbol}
                                timeframe={pn.tf}
                                chartType={chartType}
                                quote={quotes[pn.symbol]}
                                onSymbolChange={(s) => setPane(i, { symbol: s })}
                                onTimeframeChange={(tf) => setPane(i, { tf })}
                                onChartTypeChange={(ct) => patch({ chartType: ct })}
                                height="h-[320px] sm:h-[420px]"
                                compact
                                showToolbar={false}
                              />
                            </div>
                          ))}
                        </div>
                      )
                  )}
                  {centerTab !== 'chart' && renderDeskPanel(centerTab)}
                  {/* Floating command cluster — pinned flush to the stage floor.
                      The stage clips overflow, so it can never pass the layout.
                      The chart view uses its own in-chart toolbar instead. */}
                  {centerTab !== 'chart' && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden justify-center px-3 sm:flex">
                    <div className="term-panel pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#d4af37]/25 bg-[#0c0c11]/90 px-2.5 py-2 shadow-2xl backdrop-blur-xl">
                      {needsSymbol && (
                        <div className="w-28 shrink-0 sm:w-32">
                          <SymbolSearchPicker value={symbol} onChange={(s) => { patch({ symbol: s }); log(`symbol → ${s}`); }} buttonClassName="w-full justify-between !py-1.5 !text-[11px]" />
                        </div>
                      )}
                      {needsTF && (
                      <div className="flex items-center gap-0.5 rounded-xl border border-white/10 p-0.5">
                        {TFS.map((tf) => (
                          <button key={tf} onClick={() => patch({ timeframe: tf })}
                            className={`rounded-lg px-2 py-1.5 font-mono text-[11px] font-semibold ${timeframe === tf ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>{tf}</button>
                        ))}
                      </div>
                      )}
                      <button onClick={snapJournal} disabled={snapBusy} title="Snapshot to journal + download page PNG"
                        className="grid h-9 w-9 place-items-center rounded-xl border border-[#d4af37]/30 text-[#d4af37] hover:bg-[#d4af37]/10 disabled:opacity-50">
                        <Camera className={`h-4 w-4 ${snapBusy ? 'animate-pulse' : ''}`} />
                      </button>
                      {snapFlash && <span className="px-1 text-xs font-bold text-emerald-400">Saved ✓</span>}
                      {bareCluster && (
                        <button onClick={shareView} title="Share this view"
                          className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-[#8e8e93] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
                          <Share2 className="h-4 w-4" />
                        </button>
                      )}
                      {!bareCluster && centerTab !== 'chart' && (
                        <Link to={FULL_VIEW[centerTab](symbol)} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-[#8e8e93] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]" title="Full view (opens in a new tab)">
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                  )}
                </div>
                {/* Phone command bar (phone only): one compact row under the tabs.
                    The chart view uses the in-chart toolbar, so this is only
                    rendered for the non-chart tool views. */}
                {centerTab !== 'chart' && (
                  <div className="mt-2 rounded-2xl border border-[#d4af37]/25 bg-[#0c0c11]/95 p-1.5 sm:hidden">
                    <div className="flex flex-wrap items-center gap-1">
                      {needsTF && TFS.map((tf) => (
                        <button key={tf} onClick={() => patch({ timeframe: tf })}
                          className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3 font-mono text-xs font-bold ${timeframe === tf ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93]'}`}>{tf}</button>
                      ))}
                      <button onClick={snapJournal} disabled={snapBusy} title="Snapshot to journal"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#d4af37]/30 text-[#d4af37] disabled:opacity-50">
                        <Camera className={`h-4 w-4 ${snapBusy ? 'animate-pulse' : ''}`} />
                      </button>
                      {!bareCluster && (
                        <Link to={FULL_VIEW[centerTab](symbol)} target="_blank" rel="noreferrer" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 text-[#8e8e93]" title="Full view (opens in a new tab)">
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      )}
                      {snapFlash && <span className="shrink-0 px-1 text-xs font-bold text-emerald-400">Saved ✓</span>}
                    </div>
                  </div>
                )}
                <div className="mt-1.5 flex justify-end"><Attribution full /></div>
              </Card>
            </div>

            {/* Right order rail — opt-in so the chart owns the first screen. */}
            {ticketOpen && (
            <aside className="tb-term__ticket tb-desk-rail tb-desk-rail--right grid min-w-0 gap-3 sm:grid-cols-2 lg:block lg:space-y-3">
              <div className="col-span-full flex items-center justify-between gap-2 lg:hidden">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8e8e93]">Order ticket</span>
                <button type="button" onClick={() => setTicketOpen(false)} aria-label="Close order ticket" className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]"><X className="h-4 w-4" /></button>
              </div>
              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle right={<span className={`font-mono text-[10px] ${status === 'live' ? 'text-emerald-400' : 'text-[#8e8e93]'}`}>{status === 'live' ? 'LIVE' : String(status || '').toUpperCase()}</span>}>
                  Order ticket
                </SectionTitle>
                <div className="rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[0.04] p-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#f5f5f7]">{symbol}</span>
                    <span className={`font-mono text-lg font-extrabold ${up ? 'text-emerald-400' : 'text-red-400'}`}>{fmtPx(price)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#8e8e93]">
                    <span>{nameOf(symbol) || baseOf(symbol)}</span>
                    <span className={up ? 'text-emerald-400' : 'text-red-400'}>{liveChg != null ? `${up ? '+' : ''}${liveChg.toFixed(2)}%` : '—'}</span>
                  </div>
                </div>
                <label className="mt-3 block text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                  Paper account
                  <select
                    value={tradeAccountId}
                    onChange={(event) => setTradeAccountId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 text-[11px] text-[#f5f5f7] outline-none"
                  >
                    <option value="">Select account…</option>
                    {paperAccounts.map((account) => (
                      <option key={account.id} value={account.id} className="bg-[#0f0f14]">
                        {String(account.name || '').startsWith('challenge:') ? `🏆 ${account.name}` : account.name} — ${Number(account.balance || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="mt-2 block text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                  Quantity
                  <input
                    value={tradeQty}
                    onChange={(event) => setTradeQty(event.target.value)}
                    type="number"
                    min="0"
                    step="0.01"
                    className="mt-1 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 font-mono text-[12px] text-[#f5f5f7] outline-none"
                  />
                </label>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => placeChartTrade('long')}
                    disabled={!tradeAccountId || tradeBusy || price == null}
                    className="min-h-[38px] rounded-lg bg-emerald-500/15 text-[11px] font-bold text-emerald-400 disabled:opacity-40"
                  >
                    {tradeBusy === 'long' ? '…' : 'BUY / LONG'}
                  </button>
                  <button
                    type="button"
                    onClick={() => placeChartTrade('short')}
                    disabled={!tradeAccountId || tradeBusy || price == null}
                    className="min-h-[38px] rounded-lg bg-red-500/15 text-[11px] font-bold text-red-400 disabled:opacity-40"
                  >
                    {tradeBusy === 'short' ? '…' : 'SELL / SHORT'}
                  </button>
                </div>
                {!challengeAccounts.length && (
                  <Link to="/app/challenges" className="mt-2 block text-center text-[10.5px] font-semibold text-[#d4af37] hover:underline">
                    Get a challenge account →
                  </Link>
                )}
                {tradeMsg && <p className="mt-2 text-[10px] leading-relaxed text-[#8e8e93]">{tradeMsg}</p>}
                <p className="mt-2 border-t border-white/5 pt-2 text-[9.5px] leading-relaxed text-[#636366]">
                  Paper/challenge orders only. Live brokerage execution is not connected in this workspace.
                </p>
              </Card>

              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle right={<Link to="/app/journal" className="text-[10px] font-semibold text-[#d4af37] hover:underline">Journal</Link>}>
                  Open positions
                </SectionTitle>
                {trades.filter((trade) => !trade.closedAt && !trade.exit).length ? (
                  <div className="space-y-1.5">
                    {trades.filter((trade) => !trade.closedAt && !trade.exit).slice(0, 5).map((trade) => {
                      const pnl = Number(trade.pnl || 0);
                      return (
                        <div key={trade.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-2 py-1.5">
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[11px] font-bold text-[#f5f5f7]">{trade.symbol}</div>
                            <div className="text-[9px] uppercase text-[#8e8e93]">{trade.direction || 'long'} · {trade.size ?? '—'}</div>
                          </div>
                          <span className={`font-mono text-[11px] font-semibold ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-4 text-center text-[10.5px] text-[#8e8e93]">No open positions on the selected account.</p>
                )}
              </Card>

              <Card className="term-panel min-w-0 !p-3">
                <SectionTitle>Session</SectionTitle>
                <div className="space-y-1.5 text-[10.5px]">
                  <div className="flex items-center justify-between gap-2"><span className="text-[#8e8e93]">Feed</span><span className="font-mono text-[#f5f5f7]">{live?.source || '—'}</span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-[#8e8e93]">Timeframe</span><span className="font-mono text-[#f5f5f7]">{timeframe}</span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-[#8e8e93]">Chart</span><span className="font-mono text-[#f5f5f7]">{chartType}</span></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-[#8e8e93]">Workspace</span><span className="font-mono text-[#f5f5f7]">{cloudStatus}</span></div>
                  {activeAttempt && <div className="flex items-center justify-between gap-2"><span className="text-[#8e8e93]">Challenge</span><span className="truncate font-mono text-[#f5f5f7]">{String(activeAttempt.product_name || activeAttempt.product_key || '').slice(0, 32)}</span></div>}
                </div>
              </Card>
            </aside>
            )}
          </div>

          <footer className="tb-desk-status">
            <span className={`tb-desk-status__feed ${status === 'live' ? 'is-live' : ''}`}>
              <i aria-hidden /> {status === 'live' ? 'LIVE' : String(status || 'feed').toUpperCase()}
              <b>{live?.source || 'market data'}</b>
            </span>
            <span>{timeframe} · {chartType}</span>
            <span>{workspace.risk.accountId ? 'ACCOUNT FILTERED' : 'NO ACCOUNT FILTER'}</span>
            <span className="tb-desk-status__mid">PAPER EXECUTION <em>·</em> MARKET DATA ONLY</span>
            <span>{cloudStatus === 'synced' ? 'WORKSPACE SAVED' : String(cloudStatus || 'local').toUpperCase()}</span>
            <button type="button" onClick={() => setCmdOpen(true)}><kbd>⌘</kbd><kbd>K</kbd> Command</button>
          </footer>

          {(watchlistOpen || ticketOpen) && (
            <button type="button" className="tb-term-rail-backdrop" aria-label="Close terminal panels" onClick={() => { setWatchlistOpen(false); setTicketOpen(false); }} />
          )}
          {dataOpen && (
            <div className="tb-term-data" role="dialog" aria-modal="true" aria-label="Terminal market data">
              <button type="button" className="tb-term-data__backdrop" aria-label="Close market data" onClick={() => setDataOpen(false)} />
              <div className="tb-term-data__panel">
                <div className="tb-term-data__head">
                  <div>
                    <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#d4af37]">Desk data</span>
                    <span className="mt-0.5 block text-[10px] text-[#8e8e93]">Positions · orders · trades · journal · alerts · news · calendar · logs</span>
                  </div>
                  <button type="button" onClick={() => setDataOpen(false)} aria-label="Close market data" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]"><X className="h-4 w-4" /></button>
                </div>
                <div className="tb-term-data__body">
                  <BottomDock symbol={symbol} accountId={workspace.risk.accountId} logLines={logs} />
                </div>
              </div>
            </div>
          )}

          <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)}
            onSymbol={(s) => patch({ symbol: s })}
            onTimeframe={(tf) => patch({ timeframe: tf })}
            onDesk={(id) => loadPreset(id)} />
        </div>
      </TradingBibleTerminal>
    </AppLayout>
  );
}
