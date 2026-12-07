// Terminal 2.0 focus chrome.
//
// The fullscreen terminal is a chart-first workstation: a compact command
// deck with workspace tabs, an instrument strip with the quote and chart
// controls, the chart at the centre, a market/news/execution rail on the
// right and a quiet status line at the bottom. Everything here is
// presentational; the chart engine and desk state stay in
// TradingBibleChart and TerminalPremiumPage.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight, ArrowUpRight, Bell, Camera, ChevronDown, ChevronLeft, CircleDot,
  Clock3, Columns2, Gem, Grid2x2, History, Info, Layers, ListOrdered, Menu,
  MessageSquare, MonitorPlay, Newspaper, PanelRight, Redo2, RotateCcw,
  Save, Settings2, Share2, Square, Wallet, X, ZoomIn, ZoomOut,
  Crosshair,
} from 'lucide-react';
import SymbolSearchPicker from '@/components/SymbolSearchPicker';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { GLYPH_DEFINITIONS } from '@/chart/glyphs/definitions';
import TerminalHeaderTools from '@/terminal/focus/TerminalHeaderTools';
import DomPanel from '@/terminal/panels/DomPanel';
import NewsPanel from '@/terminal/panels/NewsPanel';

const QUICK_TFS = ['1m', '5m', '15m', '1h', '4h', '1d'];
const LAYOUTS = [
  { id: 'single', label: 'Single chart', icon: Square },
  { id: 'split', label: 'Two charts', icon: Columns2 },
  { id: 'quad', label: 'Four charts', icon: Grid2x2 },
];

function fmtPx(value) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 2 : 5 });
}

function fmtCompact(value) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });
}

function fmtMoney(value) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

function changeText(change) {
  const n = Number(change);
  if (!Number.isFinite(n)) return '—';
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
}

function useUtcClock() {
  const [clock, setClock] = useState(() => new Date().toISOString().slice(11, 19));
  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date().toISOString().slice(11, 19)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return clock;
}

export function FocusTopBar({
  brandHref = '',
  symbol,
  symbolName,
  timeframe,
  chartType,
  price,
  change,
  status,
  showNoFeed = false,
  showClosed = false,
  showDelayed = false,
  indicators = 0,
  candle = null,
  tabs = [],
  activeTab = 'chart',
  onTabChange,
  onSymbolChange,
  onTimeframeChange,
  onChartTypeChange,
  onIndicators,
  onGlyphs,
  onSnapshot,
  onShare,
  publicMode = false,
  onOpenMarket,
  onOpenNav,
  alertHref = '',
  replayActive = false,
  onReplay,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onSettings,
  onCompare,
  compareSymbol = '',
  layout = 'single',
  onLayoutChange,
  onSaveLayout,
}) {
  const up = (Number(change) || 0) >= 0;
  const clock = useUtcClock();
  const feedLabel = showNoFeed
    ? 'NO FEED'
    : showClosed
      ? 'CLOSED'
      : showDelayed
        ? 'DELAYED'
        : status === 'live'
          ? 'LIVE'
          : String(status || 'FEED').toUpperCase();
  const feedLive = !showNoFeed && !showClosed && !showDelayed && status === 'live';

  return (
    <>
      <header className="tb-focus-top">
        <div className="tb-focus-top__lead">
          {onOpenNav ? (
            <button
              type="button"
              className="tb-focus-nav"
              onClick={onOpenNav}
              title="Open navigation"
              aria-label="Open navigation"
              aria-haspopup="dialog"
            >
              <Menu aria-hidden />
            </button>
          ) : null}
          {brandHref ? (
            <Link to={brandHref} className="tb-focus-brand tb-header-logo" aria-label="Open the TradingBible public terminal">
              <img src={TRADINGBIBLE_LOGO} alt="TradingBible" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
            </Link>
          ) : (
            <span className="tb-focus-brand tb-header-logo" aria-hidden>
              <img src={TRADINGBIBLE_LOGO} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
            </span>
          )}
          <span className="tb-focus-wordmark"><BrandName name="TradingBible" /></span>
          {publicMode ? <span className="tb-focus-public-tag">PUBLIC · READ-ONLY</span> : null}
        </div>

        {tabs.length > 0 ? (
          <nav className="tb-focus-workspaces" role="tablist" aria-label="Terminal workspaces">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange?.(tab.id)}
                  className={active ? 'is-active' : ''}
                >
                  {Icon ? <Icon aria-hidden /> : null}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        ) : <span className="tb-focus-workspaces tb-focus-workspaces--empty" aria-hidden />}

        <div className="tb-focus-top__controls">
          {onReplay ? (
            <button
              type="button"
              onClick={onReplay}
              className={`tb-focus-tool tb-focus-tool--replay${replayActive ? ' is-on' : ''}`}
              title={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'}
              aria-label={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'}
              aria-pressed={replayActive}
            >
              <History aria-hidden />
              <span className="tb-focus-tool__label">{replayActive ? 'Exit replay' : 'Replay'}</span>
            </button>
          ) : null}
          {onGlyphs ? (
            <button
              type="button"
              onClick={onGlyphs}
              className={`tb-focus-tool tb-focus-tool--icon md:hidden${String(chartType).startsWith('glyph-') ? ' is-on' : ''}`}
              title="TradingBible Glyphs"
              aria-label="Open TradingBible Glyph studio"
            >
              <Gem aria-hidden />
            </button>
          ) : null}
          {onSettings ? (
            <button
              type="button"
              onClick={onSettings}
              className="tb-focus-tool tb-focus-tool--icon md:hidden"
              title="Chart settings"
              aria-label="Chart settings"
            >
              <Settings2 aria-hidden />
            </button>
          ) : null}
          <div className="tb-focus-history tb-focus-tool--desktop" role="group" aria-label="Chart history">
            <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo drawing" aria-label="Undo drawing">
              <RotateCcw aria-hidden />
            </button>
            <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo drawing" aria-label="Redo drawing">
              <Redo2 aria-hidden />
            </button>
          </div>
          {onLayoutChange ? (
            <div className="tb-focus-layouts" role="group" aria-label="Chart layout">
              {LAYOUTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onLayoutChange(item.id)}
                  className={layout === item.id ? 'is-active' : ''}
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={layout === item.id}
                >
                  <item.icon aria-hidden />
                </button>
              ))}
            </div>
          ) : null}
          {onSaveLayout ? (
            <button type="button" className="tb-focus-tool tb-focus-tool--icon tb-focus-tool--desktop" onClick={onSaveLayout} title="Save this layout" aria-label="Save this layout">
              <Save aria-hidden />
            </button>
          ) : null}
          {onSettings ? (
            <button type="button" className="tb-focus-tool tb-focus-tool--icon tb-focus-tool--desktop" onClick={onSettings} title="Chart settings" aria-label="Chart settings">
              <Settings2 aria-hidden />
            </button>
          ) : null}
          <button type="button" className="tb-focus-tool tb-focus-tool--icon tb-focus-tool--desktop" onClick={onSnapshot} title="Snapshot to journal" aria-label="Snapshot to journal">
            <Camera aria-hidden />
          </button>
          <button type="button" className="tb-focus-tool tb-focus-tool--icon tb-focus-tool--desktop" onClick={onShare} title="Share this view" aria-label="Share this view">
            <Share2 aria-hidden />
          </button>
          {alertHref ? (
            <Link to={alertHref} target="_blank" rel="noreferrer" className="tb-focus-tool tb-focus-tool--icon" title="Price alerts (opens in a new tab)" aria-label="Price alerts (opens in a new tab)">
              <Bell aria-hidden />
            </Link>
          ) : null}
          <span className="tb-focus-divider tb-focus-divider--tools" aria-hidden />
          <TerminalHeaderTools className="tb-focus-account" newTabLinks />
          <button type="button" className="tb-focus-market-btn" onClick={onOpenMarket} aria-label="Open market and order panel">
            <PanelRight aria-hidden />
            <span>Markets</span>
          </button>
        </div>
      </header>

      <div className="tb-focus-quote">
        <div className="tb-focus-quote__identity">
          <SymbolSearchPicker
            value={symbol}
            onChange={onSymbolChange}
            buttonClassName="tb-focus-symbol-picker"
            dropdownClassName="!z-[170]"
          />
          <span className="tb-focus-name">{symbolName}</span>
          {showNoFeed && <span className="tb-focus-tag is-sim">NO FEED</span>}
          {showClosed && <span className="tb-focus-tag is-closed">CLOSED</span>}
          {showDelayed && <span className="tb-focus-tag is-delayed">DELAYED</span>}
        </div>

        <div className="tb-focus-quote__price" aria-label={`${symbol} ${fmtPx(price)} ${changeText(change)}`}>
          <span className="tb-focus-price">{fmtPx(price)}</span>
          <span className={`tb-focus-change ${up ? 'is-up' : 'is-down'}`}>{changeText(change)}</span>
          <span className={`tb-focus-pulse ${feedLive ? 'is-live' : ''}`}>
            <i aria-hidden /> {feedLabel}
          </span>
        </div>

        <div className="tb-focus-quote__controls">
          <div className="tb-focus-tfs" role="group" aria-label="Chart timeframe">
            {QUICK_TFS.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={timeframe === tf ? 'is-active' : ''}
                aria-pressed={timeframe === tf}
              >
                {tf}
              </button>
            ))}
          </div>
          <label className="tb-focus-select-wrap">
            <span className="sr-only">Chart type</span>
            <select value={chartType} onChange={(event) => onChartTypeChange(event.target.value)} className="tb-focus-select">
              <optgroup label="Classic">
                <option value="candle">Candles</option>
                <option value="hollow">Hollow</option>
                <option value="bar">Bars</option>
                <option value="line">Line</option>
                <option value="area">Area</option>
                <option value="baseline">Baseline</option>
              </optgroup>
              <optgroup label="TradingBible Glyphs">
                {GLYPH_DEFINITIONS.map((definition) => (
                  <option key={definition.id} value={definition.chartType}>{definition.name}</option>
                ))}
              </optgroup>
            </select>
            <ChevronDown aria-hidden />
          </label>
          {onGlyphs ? (
            <button
              type="button"
              className={`tb-focus-tool tb-focus-tool--label${String(chartType).startsWith('glyph-') ? ' is-on' : ''}`}
              onClick={onGlyphs}
              title="TradingBible Glyphs"
              aria-label="Open TradingBible Glyph studio"
            >
              <Gem aria-hidden />
              <span className="hidden sm:inline">Glyphs</span>
            </button>
          ) : null}
          <button type="button" className="tb-focus-tool tb-focus-tool--label" onClick={onIndicators} title="Indicators">
            <Layers aria-hidden />
            <span>Indicators</span>
            <b>{indicators}</b>
          </button>
          {onCompare ? (
            <button type="button" className={`tb-focus-tool tb-focus-tool--label${compareSymbol ? ' is-on' : ''}`} onClick={onCompare} title="Compare or add an overlay">
              <ArrowLeftRight aria-hidden />
              <span>{compareSymbol || 'Compare'}</span>
            </button>
          ) : null}
        </div>

        <div className="tb-focus-quote__stats">
          {candle ? (
            <>
              <span>O <b>{fmtPx(candle.open)}</b></span>
              <span>H <b>{fmtPx(candle.high)}</b></span>
              <span>L <b>{fmtPx(candle.low)}</b></span>
              <span>C <b>{fmtPx(candle.close)}</b></span>
              <span>V <b>{fmtCompact(candle.volume)}</b></span>
            </>
          ) : null}
          <span className="tb-focus-quote__clock"><Clock3 aria-hidden /> {clock} UTC</span>
        </div>
      </div>
    </>
  );
}

export function FocusStatusBar({
  status, source, bars, totalBars = 0, replayActive = false, objects, timeframe,
  chartType, viewLabel = '', workspace, publicMode = false, feedState = '', onZoomIn, onZoomOut, onResetView,
}) {
  const clock = useUtcClock();
  const chartLabel = GLYPH_DEFINITIONS.find((definition) => definition.chartType === chartType)?.shortName || chartType;
  const label = replayActive
    ? 'REPLAY'
    : feedState === 'unavailable'
      ? 'NO FEED'
      : feedState === 'closed'
        ? 'CLOSED'
        : feedState === 'delayed'
          ? 'DELAYED'
          : feedState === 'live' || status === 'live'
            ? 'LIVE'
            : String(feedState || status || 'FEED').toUpperCase();
  return (
    <footer className="tb-focus-status">
      <span className="tb-focus-status__feed">
        <i className={label === 'LIVE' ? 'is-live' : ''} aria-hidden />
        <b>{label}</b>
        <span>{replayActive ? 'practice' : source}</span>
      </span>
      <span>{bars}{totalBars ? `/${totalBars}` : ''} bars</span>
      <span>{objects} objects</span>
      <span className="tb-focus-status__mid">{publicMode ? 'PUBLIC DESK' : 'PAPER DESK'} <em>·</em> MARKET DATA ONLY</span>
      <span>{viewLabel ? viewLabel.toUpperCase() : `${timeframe} · ${chartLabel}`}</span>
      <span className="tb-focus-status__workspace">{workspace === 'synced' ? 'WORKSPACE SAVED' : String(workspace || 'LOCAL').toUpperCase()}</span>
      <div className="tb-focus-status__tools">
        {onZoomOut ? <button type="button" onClick={onZoomOut} title="Zoom out" aria-label="Zoom out"><ZoomOut aria-hidden /></button> : null}
        {onResetView ? <button type="button" onClick={onResetView} title="Fit chart" aria-label="Fit chart"><Crosshair aria-hidden /></button> : null}
        {onZoomIn ? <button type="button" onClick={onZoomIn} title="Zoom in" aria-label="Zoom in"><ZoomIn aria-hidden /></button> : null}
        <span className="tb-focus-status__clock">{clock} UTC</span>
      </div>
    </footer>
  );
}

function RailTabs({ tab, onChange, showMarkets = true }) {
  const tabs = [
    ...(showMarkets ? [['markets', 'Markets']] : []),
    ['orderbook', 'Book'],
    ['news', 'News'],
    ['trade', 'Ticket'],
    ['info', 'Account'],
  ];
  return (
    <div className="tb-focus-rail__tabs" role="tablist" aria-label="Market panel">
      {tabs.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => onChange(id)}
          className={tab === id ? 'is-active' : ''}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function FocusSideRail({ active = 'trade', onChange }) {
  // The watchlist already lives in the docked left rail. Keeping it out of
  // this rail removes the duplicated market list and leaves room for the
  // desk-specific panels plus the two live utilities.
  const items = [
    ['trade', 'Ticket', Wallet],
    ['orderbook', 'Order book', ListOrdered],
    ['news', 'News', Newspaper],
    ['info', 'Account', Info],
  ];
  const openUtility = (eventName) => {
    try { window.dispatchEvent(new CustomEvent(eventName)); } catch { /* ignore */ }
  };
  return (
    <nav className="tb-focus-side-rail" aria-label="Chart panels">
      {items.map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange?.(id)}
          className={active === id ? 'is-active' : ''}
          title={label}
          aria-label={label}
          aria-pressed={active === id}
        >
          <Icon aria-hidden />
        </button>
      ))}
      <span className="tb-focus-side-rail__sep" aria-hidden />
      <button type="button" onClick={() => openUtility('tb:open-tv')} title="TradingBible TV" aria-label="Open TradingBible TV">
        <MonitorPlay aria-hidden />
      </button>
      <button type="button" onClick={() => openUtility('tb:open-live-chat')} title="Live chat and SI support" aria-label="Open live chat and SI support">
        <MessageSquare aria-hidden />
      </button>
    </nav>
  );
}

export function FocusMarketRail({
  desk, activeSymbol, onSelectSymbol, onClose, onCollapse, mobile = false, panel, onPanelChange, alertHref = '',
  hideTabs = false, showMarketsTab = true,
}) {
  const [localTab, setLocalTab] = useState('markets');
  const tab = panel || localTab;
  const setTab = onPanelChange || setLocalTab;
  const [qty, setQty] = useState(() => String(desk?.qty || '0.10'));
  useEffect(() => { setQty(String(desk?.qty || '0.10')); }, [desk?.qty]);
  if (!desk) return null;

  const watchlist = Array.isArray(desk.watchlist) ? desk.watchlist : [];
  const accounts = Array.isArray(desk.accounts) ? desk.accounts : [];
  const positions = Array.isArray(desk.positions) ? desk.positions : [];
  const selectedAccount = desk.accountId || '';
  const titles = {
    markets: 'Markets',
    orderbook: 'Order book',
    news: 'News',
    trade: 'Execute',
    info: 'Account',
  };

  const submit = (side) => {
    const amount = Number(qty);
    if (!(amount > 0)) return;
    desk.onTrade?.(side, amount);
  };

  return (
    <aside className={`tb-focus-rail ${mobile ? 'is-mobile' : ''}`} aria-label="Market and order panel">
      <div className="tb-focus-rail__head">
        <div>
          <span className="tb-focus-rail__eyebrow">DESK</span>
          <strong>{titles[tab] || 'Markets'}</strong>
        </div>
        {onCollapse ? (
          <button type="button" onClick={onCollapse} aria-label="Collapse watchlist" title="Collapse watchlist" className="tb-focus-rail__close">
            <ChevronLeft aria-hidden />
          </button>
        ) : null}
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close market panel" className="tb-focus-rail__close">
            <X aria-hidden />
          </button>
        ) : null}
      </div>
      {hideTabs ? null : <RailTabs tab={tab} onChange={setTab} showMarkets={showMarketsTab} />}

      <div className="tb-focus-rail__body">
        {tab === 'markets' && (
          <>
            <div className="tb-focus-rail__section-head">
              <span>Watchlist</span>
              {desk.manageHref ? <Link to={desk.manageHref} target="_blank" rel="noreferrer" title="Manage watchlists (opens in a new tab)">Manage <ArrowUpRight aria-hidden /></Link> : null}
            </div>
            <div className="tb-focus-market-list">
              {watchlist.map((row) => {
                const up = (Number(row.change) || 0) >= 0;
                return (
                  <button
                    key={row.symbol}
                    type="button"
                    onClick={() => onSelectSymbol?.(row.symbol)}
                    className={`tb-focus-market ${row.symbol === activeSymbol ? 'is-active' : ''}`}
                  >
                    <span className="tb-focus-market__id">
                      <b>{row.symbol}</b>
                      <small>{row.name || row.symbol}</small>
                    </span>
                    <span className="tb-focus-market__quote">
                      <b>{fmtPx(row.price)}</b>
                      <small className={up ? 'is-up' : 'is-down'}>{changeText(row.change)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="tb-focus-rail__add">
              <SymbolSearchPicker
                value="Add market…"
                onChange={desk.onAddSymbol}
                buttonClassName="tb-focus-add"
                dropdownClassName="!z-[180]"
              />
            </div>
            <div className="tb-focus-rail__mini">
              <span>
                <i className={desk.feedState === 'live' ? 'is-live' : ''} aria-hidden />{' '}
                {desk.feedState === 'live'
                  ? 'Live market data'
                  : desk.feedState === 'closed'
                    ? 'Closed market'
                    : desk.feedState === 'unavailable'
                      ? 'No market feed'
                      : 'Delayed market data'}
              </span>
              <span>{desk.feed || 'No provider'}</span>
            </div>
          </>
        )}

        {tab === 'orderbook' && (
          desk.onPaperOrder ? (
            <DomPanel symbol={activeSymbol} price={desk.price} onPaperOrder={desk.onPaperOrder} compact />
          ) : (
            <p className="tb-focus-empty">Connect a paper or challenge account to unlock the ladder.</p>
          )
        )}

        {tab === 'news' && (
          <NewsPanel symbol={activeSymbol} headlineLimit={4} channelLimit={4} />
        )}

        {tab === 'trade' && (
          desk.publicMode ? (
            <div className="tb-focus-public-card">
              <div>
                <span className="tb-focus-public-card__eyebrow">PUBLIC DESK</span>
                <strong>Research access, not an account.</strong>
                <p>Charts, order flow, footprint, heatmaps, DOM, TV and news are open read-only. Paper tickets, alerts and saved workspaces unlock with a member account.</p>
              </div>
              <div className="tb-focus-ticket-actions">
                <Link to="/login" className="tb-focus-public-action is-buy">Sign in</Link>
                <Link to="/pricing" className="tb-focus-public-action is-sell">View plans</Link>
              </div>
              <p className="tb-focus-disclaimer">No order is placed from this page. No live brokerage execution is connected.</p>
            </div>
          ) : (
          <>
            <div className="tb-focus-ticket-head">
              <div>
                <span>{activeSymbol}</span>
                <small>{desk.symbolName || 'Selected market'}</small>
              </div>
              <div className="tb-focus-ticket-price">
                <b>{fmtPx(desk.price)}</b>
                <small className={(Number(desk.change) || 0) >= 0 ? 'is-up' : 'is-down'}>{changeText(desk.change)}</small>
              </div>
            </div>
            <label className="tb-focus-field">
              <span>Paper account</span>
              <select value={selectedAccount} onChange={(event) => desk.onAccountChange?.(event.target.value)}>
                <option value="">Select account…</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {String(account.name || '').startsWith('challenge:') ? `🏆 ${account.name}` : account.name} — {fmtMoney(account.balance)}
                  </option>
                ))}
              </select>
            </label>
            <label className="tb-focus-field">
              <span>Quantity</span>
              <div className="tb-focus-qty">
                <button type="button" onClick={() => setQty((value) => String(Math.max(0.01, Number(value) - 0.01).toFixed(2)))} aria-label="Decrease quantity">−</button>
                <input
                  value={qty}
                  onChange={(event) => setQty(event.target.value)}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                />
                <button type="button" onClick={() => setQty((value) => String((Number(value) + 0.01).toFixed(2)))} aria-label="Increase quantity">+</button>
              </div>
            </label>
            <div className="tb-focus-ticket-actions">
              <button type="button" className="is-buy" onClick={() => submit('long')} disabled={!selectedAccount || desk.busy || !Number.isFinite(Number(desk.price))}>
                <span>BUY</span><small>LONG</small>
              </button>
              <button type="button" className="is-sell" onClick={() => submit('short')} disabled={!selectedAccount || desk.busy || !Number.isFinite(Number(desk.price))}>
                <span>SELL</span><small>SHORT</small>
              </button>
            </div>
            {desk.message ? <p className="tb-focus-ticket-message">{desk.message}</p> : null}
            {!accounts.length ? (
              <Link to="/app/challenges" target="_blank" rel="noreferrer" className="tb-focus-ticket-link">Get a challenge account <ArrowUpRight aria-hidden /></Link>
            ) : null}
            <p className="tb-focus-disclaimer">Paper/challenge orders only. Live brokerage execution is not connected in this workspace.</p>
          </>
          )
        )}

        {tab === 'info' && (
          <div className="tb-focus-info">
            {desk.publicMode ? (
              <div className="tb-focus-info__public">
                <span className="tb-focus-rail__eyebrow">READ-ONLY SESSION</span>
                <p>This is the public desk. No account, positions or saved workspace are attached.</p>
                <Link to="/login" className="tb-focus-ticket-link">Sign in to load your desk <ArrowUpRight aria-hidden /></Link>
              </div>
            ) : (
              [
                ['Desk', 'Paper / challenge'],
                ['Workspace', desk.workspace || 'local'],
                ['Challenge', desk.challenge || 'None'],
              ].map(([label, value]) => (
                <div key={label} className="tb-focus-info__row">
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))
            )}
            <div className="tb-focus-info__block">
              <span>Open positions</span>
              {positions.length ? positions.slice(0, 4).map((position) => (
                <div key={position.id || `${position.symbol}-${position.direction}`} className="tb-focus-position">
                  <div>
                    <b>{position.symbol}</b>
                    <small>{String(position.direction || 'long').toUpperCase()} · {position.size ?? '—'}</small>
                  </div>
                  <span className={(Number(position.pnl) || 0) >= 0 ? 'is-up' : 'is-down'}>
                    {(Number(position.pnl) || 0) >= 0 ? '+' : ''}{Number(position.pnl || 0).toFixed(2)}
                  </span>
                </div>
              )) : <p className="tb-focus-empty">No open positions on this desk.</p>}
            </div>
            <button type="button" className="tb-focus-data-btn" onClick={desk.onOpenData}>
              <Wallet aria-hidden /> Open desk data
            </button>
            {alertHref ? (
              <Link to={alertHref} target="_blank" rel="noreferrer" className="tb-focus-ticket-link">Manage price alerts <ArrowUpRight aria-hidden /></Link>
            ) : null}
          </div>
        )}
      </div>

      <div className="tb-focus-rail__foot">
        <span><CircleDot aria-hidden /> {desk.publicMode ? 'READ-ONLY' : 'PAPER'}</span>
        <span>v2.0</span>
      </div>
    </aside>
  );
}
