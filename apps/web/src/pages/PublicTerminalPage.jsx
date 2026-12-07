import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CandlestickChart, Flame, Grid2x2, Layers, ListOrdered, Newspaper, Tv,
} from 'lucide-react';
import TradingBibleChart from '@/components/TradingBibleChart';
import TerminalTvPanel from '@/terminal/panels/TerminalTvPanel';
import DomPanel from '@/terminal/panels/DomPanel';
import {
  TBFootprint, TBHeatmap, TBNews, TBOrderflow,
} from '@/terminal/TradingBibleTerminal';
import { useQuotes } from '@/hooks/useQuotes';
import { useIsPhone } from '@/hooks/use-mobile';
import { ALL_SYMBOLS } from '@/lib/symbols';

const PUBLIC_WATCHLIST = ['BTCUSD', 'ETHUSD', 'XAUUSD', 'EURUSD', 'NAS100', 'SPX', 'AAPL', 'NVDA'];
const NAME_BY_SYMBOL = new Map(ALL_SYMBOLS.map((item) => [item.symbol, item.name]));
const PUBLIC_TABS = [
  { id: 'chart', label: 'Chart', icon: CandlestickChart },
  { id: 'orderflow', label: 'Order Flow', icon: Layers },
  { id: 'footprint', label: 'Footprint', icon: Grid2x2 },
  { id: 'heatmap', label: 'Heatmap', icon: Flame },
  { id: 'dom', label: 'DOM', icon: ListOrdered },
  { id: 'tv', label: 'TV', icon: Tv },
  { id: 'news', label: 'News', icon: Newspaper },
];
const VALID_TABS = new Set(PUBLIC_TABS.map((tab) => tab.id));
const PANE_DEFAULTS = [
  { symbol: 'BTCUSD', tf: '1h', chartType: 'candle' },
  { symbol: 'ETHUSD', tf: '1h', chartType: 'candle' },
  { symbol: 'XAUUSD', tf: '4h', chartType: 'candle' },
  { symbol: 'EURUSD', tf: '1h', chartType: 'candle' },
];

function cleanSymbol(value, fallback = 'BTCUSD') {
  const symbol = String(value || '').toUpperCase();
  return NAME_BY_SYMBOL.has(symbol) ? symbol : fallback;
}

export default function PublicTerminalPage() {
  const isPhone = useIsPhone();
  const [params, setParams] = useSearchParams();
  const urlSymbol = cleanSymbol(params.get('symbol'));
  const urlView = String(params.get('view') || 'chart').toLowerCase();
  const [symbol, setSymbol] = useState(urlSymbol);
  const [timeframe, setTimeframe] = useState('1h');
  const [chartType, setChartType] = useState('candle');
  const [layout, setLayout] = useState('single');
  const [tab, setTab] = useState(VALID_TABS.has(urlView) ? urlView : 'chart');
  const [panes, setPanes] = useState(PANE_DEFAULTS);
  const [watchlist, setWatchlist] = useState(PUBLIC_WATCHLIST);

  const quoteSymbols = useMemo(
    () => [...new Set([...watchlist, symbol, ...panes.map((pane) => pane.symbol)].filter(Boolean))],
    [watchlist, symbol, panes],
  );
  const { quotes, status } = useQuotes(quoteSymbols, { refreshMs: 15000 });
  const quote = quotes[symbol] || null;
  const price = typeof quote?.price === 'number' ? quote.price : null;
  const change = Number(quote?.changePercent);

  useEffect(() => {
    if (urlSymbol !== symbol) setSymbol(urlSymbol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSymbol]);
  useEffect(() => {
    if (urlView === 'indicators') { setTab('chart'); return; }
    if (VALID_TABS.has(urlView) && urlView !== tab) setTab(urlView);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlView]);
  useEffect(() => {
    if (isPhone && layout !== 'single') setLayout('single');
  }, [isPhone, layout]);
  // The old dashboard/exit URLs are not separate terminal modes. Strip the
  // legacy parameters on arrival instead of leaving a stale canonical URL.
  useEffect(() => {
    if (!params.has('desk') && !params.has('fullscreen')) return;
    const next = new URLSearchParams(params);
    next.delete('desk');
    next.delete('fullscreen');
    setParams(next, { replace: true });
  }, [params, setParams]);

  const patchUrl = useCallback((next = {}) => {
    const query = new URLSearchParams(params);
    if (next.symbol) query.set('symbol', next.symbol);
    if (next.view) query.set('view', next.view);
    query.delete('desk');
    query.delete('fullscreen');
    setParams(query, { replace: true });
  }, [params, setParams]);

  const changeSymbol = useCallback((next) => {
    const clean = cleanSymbol(next, symbol);
    setSymbol(clean);
    patchUrl({ symbol: clean });
  }, [patchUrl, symbol]);

  const changeTab = useCallback((next) => {
    if (!VALID_TABS.has(next)) return;
    setTab(next);
    patchUrl({ view: next });
  }, [patchUrl]);

  const changePane = (index, next) => {
    if (index === 0) {
      if (next.symbol) changeSymbol(next.symbol);
      if (next.tf) setTimeframe(next.tf);
      if (next.chartType) setChartType(next.chartType);
      return;
    }
    setPanes((current) => current.map((pane, i) => (
      i === index
        ? {
            ...pane,
            ...(next.symbol ? { symbol: cleanSymbol(next.symbol, pane.symbol) } : {}),
            ...(next.tf ? { tf: next.tf } : {}),
            ...(next.chartType ? { chartType: next.chartType } : {}),
          }
        : pane
    )));
  };

  const focusPanes = layout === 'quad'
    ? [{ symbol, tf: timeframe, chartType }, ...panes.slice(1, 4)]
    : layout === 'split'
      ? [{ symbol, tf: timeframe, chartType }, panes[1]]
      : [];

  const addSymbol = (next) => {
    const clean = cleanSymbol(next, '');
    if (!clean) return;
    setWatchlist((current) => (current.includes(clean) ? current : [...current, clean]));
    changeSymbol(clean);
  };

  const shareView = async () => {
    const url = `${window.location.origin}/app/terminal?symbol=${encodeURIComponent(symbol)}&view=${encodeURIComponent(tab)}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'TradingBible public terminal', url }); return; }
      await navigator.clipboard.writeText(url);
    } catch { /* clipboard/share unavailable */ }
  };

  const desk = {
    publicMode: true,
    workspace: 'public',
    watchlist: watchlist.map((rowSymbol) => ({
      symbol: rowSymbol,
      name: NAME_BY_SYMBOL.get(rowSymbol) || rowSymbol,
      price: quotes[rowSymbol]?.price,
      change: Number(quotes[rowSymbol]?.changePercent),
    })),
    accounts: [],
    positions: [],
    feed: status === 'live' ? 'Live feed' : status === 'delayed' ? 'Delayed feed' : String(status || 'Public feed').toUpperCase(),
    price,
    change,
    symbolName: NAME_BY_SYMBOL.get(symbol) || symbol,
    onSelectSymbol: changeSymbol,
    onAddSymbol: addSymbol,
    manageHref: '/markets',
    onOpenData: () => { window.location.href = '/data-sources'; },
  };

  const wrap = 'flex h-full min-h-0 flex-col p-0';
  const deskPanel = tab === 'orderflow'
    ? <div className={wrap}><TBOrderflow fill symbol={symbol} onSymbolChange={changeSymbol} /></div>
    : tab === 'footprint'
      ? <div className={wrap}><TBFootprint fill symbol={symbol} onSymbolChange={changeSymbol} /></div>
      : tab === 'heatmap'
        ? <div className={wrap}><TBHeatmap fill category="all" period="1d" onSelect={(next) => changeSymbol(typeof next === 'string' ? next : next?.symbol)} /></div>
        : tab === 'dom'
          ? <div className={wrap}><DomPanel fill symbol={symbol} price={price} /></div>
          : tab === 'tv'
            ? <div className={wrap}><TerminalTvPanel fill /></div>
            : tab === 'news'
              ? <div className={wrap}><TBNews fill symbol={symbol} /></div>
              : null;

  return (
    <>
      <h2 className="sr-only">TradingBible public terminal — charts, order flow, footprint, heatmap, DOM, TV and news</h2>
      <TradingBibleChart
        symbol={symbol}
        timeframe={timeframe}
        chartType={chartType}
        quote={quote}
        height="h-full"
        hidePicker={false}
        brandHref="/"
        publicMode
        fullscreenSignal="public-terminal"
        layout={layout}
        onLayoutChange={setLayout}
        focusPanes={focusPanes}
        onFocusPaneChange={changePane}
        openIndicatorsSignal={urlView === 'indicators' ? 'public-indicators' : 0}
        onSymbolChange={changeSymbol}
        onTimeframeChange={setTimeframe}
        onChartTypeChange={setChartType}
        onShare={shareView}
        onSnapshot={shareView}
        desk={desk}
        deskTabs={PUBLIC_TABS}
        deskTab={tab}
        onDeskTabChange={changeTab}
        deskPanel={tab !== 'chart' ? deskPanel : null}
      />
    </>
  );
}
