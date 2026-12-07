import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart as AreaIcon,
  ArrowUpRight,
  BarChart3,
  Baseline,
  Bell,
  BookMarked,
  Camera,
  CandlestickChart,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  Circle,
  Columns2,
  Copy,
  Crosshair,
  Download,
  Ellipsis,
  Eraser,
  Eye,
  EyeOff,
  Gem,
  GitBranch,
  Grid2x2,
  History,
  Layers,
  LineChart as LineIcon,
  List,
  Loader2,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  MousePointer2,
  MoveUpRight,
  MoveVertical,
  Palette,
  Redo2,
  RotateCcw,
  Ruler,
  Save,
  Settings2,
  Share2,
  Spline,
  Square,
  Trash2,
  TrendingUp,
  Triangle,
  Type,
  Unlock,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  createChart,
  createTextWatermark,
} from 'lightweight-charts';
import { createPortal } from 'react-dom';
import { useTheme } from '@/hooks/useTheme';
import { useCandles } from '@/hooks/useCandles';
import { useDrawings } from '@/hooks/useDrawings';
import { INDICATOR_DEFS } from '@/lib/indicators';
import { TIMEFRAME_GROUPS, isKnownTimeframe, timeframeMinutes } from '@/lib/chartTimeframes';
import { ALL_SYMBOLS } from '@/lib/symbols';
import SymbolSearchPicker from '@/components/SymbolSearchPicker';
import IndicatorPicker from '@/components/IndicatorPicker';
import ChartReplayBar from '@/components/ChartReplayBar';
import TradingViewChart from '@/components/TradingViewChart';
import { TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { DrawingPrimitive } from '@/chart/drawing/DrawingPrimitive';
import { useDrawingInteraction } from '@/chart/drawing/useDrawingInteraction';
import GlyphPicker from '@/chart/glyphs/GlyphPicker';
import GlyphSettings from '@/chart/glyphs/GlyphSettings';
import { GlyphPaneView } from '@/chart/glyphs/GlyphPaneView';
import { buildGlyphData } from '@/chart/glyphs/math';
import {
  GLYPH_DEFINITIONS,
  glyphDataBadge,
  glyphDefinition,
  glyphIdFromChartType,
  isGlyphChartType,
} from '@/chart/glyphs/definitions';
import {
  defaultGlyphSettings,
  glyphSettingsFor,
  readGlyphSettings,
  writeGlyphSettings,
} from '@/chart/glyphs/settings';
import { FocusMarketRail, FocusSideRail, FocusStatusBar, FocusTopBar } from '@/terminal/focus/FocusChrome';

const CLASSIC_CHART_TYPES = [
  { id: 'candle', label: 'Candles', icon: CandlestickChart },
  { id: 'hollow', label: 'Hollow candles', icon: CandlestickChart },
  { id: 'bar', label: 'Bars', icon: BarChart3 },
  { id: 'line', label: 'Line', icon: LineIcon },
  { id: 'area', label: 'Area', icon: AreaIcon },
  { id: 'baseline', label: 'Baseline', icon: Baseline },
];

const CHART_TYPES = [
  ...CLASSIC_CHART_TYPES,
  ...GLYPH_DEFINITIONS.map((definition) => ({
    id: definition.chartType,
    label: definition.name,
    icon: Gem,
    glyphId: definition.id,
  })),
];

function ChartTypeOptions({ types = CHART_TYPES }) {
  const classic = types.filter((type) => !type.glyphId);
  const glyphs = types.filter((type) => type.glyphId);
  return (
    <>
      <optgroup label="Classic charts">
        {classic.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
      </optgroup>
      {glyphs.length ? (
        <optgroup label="TradingBible Glyphs">
          {glyphs.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
        </optgroup>
      ) : null}
    </>
  );
}

const DRAW_TOOLS = [
  { id: 'cursor', label: 'Cursor', icon: MousePointer2, clicks: 0 },
  { id: 'trend', label: 'Trend line', icon: TrendingUp, clicks: 2 },
  { id: 'hline', label: 'Horizontal line', icon: Minus, clicks: 1 },
  { id: 'vline', label: 'Vertical line', icon: MoveVertical, clicks: 1 },
  { id: 'ray', label: 'Ray', icon: Spline, clicks: 2 },
  { id: 'rect', label: 'Rectangle', icon: Square, clicks: 2 },
  { id: 'ellipse', label: 'Ellipse', icon: Circle, clicks: 2 },
  { id: 'triangle', label: 'Triangle', icon: Triangle, clicks: 3 },
  { id: 'channel', label: 'Parallel channel', icon: GitBranch, clicks: 3 },
  { id: 'fib', label: 'Fibonacci retracement', icon: ChartNoAxesCombined, clicks: 2 },
  { id: 'path', label: 'Path', icon: Waypoints, clicks: 0 },
  { id: 'arrow', label: 'Arrow', icon: MoveUpRight, clicks: 2 },
  { id: 'text', label: 'Text label', icon: Type, clicks: 1 },
  { id: 'measure', label: 'Measure', icon: Ruler, clicks: 2 },
];

const COMPACT_TOOL_IDS = ['cursor', 'trend', 'hline', 'rect', 'fib', 'path', 'text', 'measure'];

const LAYOUTS = [
  { id: 'single', label: 'Single chart', icon: Square },
  { id: 'split', label: 'Two charts', icon: Columns2 },
  { id: 'quad', label: 'Four charts', icon: Grid2x2 },
];

const DEFAULT_SETTINGS = {
  showVolume: true,
  showGrid: true,
  showWatermark: true,
  showLastPrice: true,
  crosshair: 'magnet',
  scale: 'normal',
  upColor: '#3ddc97',
  downColor: '#ff5c7a',
  lineColor: '#e7c66b',
};

const DEFAULT_TOOL_STYLE = {
  color: '#d4af37',
  lineWidth: 1.5,
  lineStyle: 'solid',
  fillOpacity: 0.08,
  fontSize: 12,
};

const SETTINGS_KEY = 'tb:chart-settings:v1';
const TOOL_STYLE_KEY = 'tb:chart-tool-styles:v1';
const COMPARE_KEY = 'tb:chart-compare:v1';
const COMPARE_MAP_KEY = 'tb:chart-compare-map:v1';
const REPLAY_JOURNAL_KEY = 'tb:replay-journal:v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readSettings() {
  const saved = readJson(SETTINGS_KEY, {});
  return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === 'object' ? saved : {}) };
}

function readToolStyles() {
  const saved = readJson(TOOL_STYLE_KEY, {});
  return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

function styleForTool(styles, tool) {
  return { ...DEFAULT_TOOL_STYLE, ...(styles?.[tool] && typeof styles[tool] === 'object' ? styles[tool] : {}) };
}

function indicatorStorageKey(symbol, instanceKey = 'main') {
  const scope = instanceKey && instanceKey !== 'main' ? `${instanceKey}:` : '';
  return `tb:indicators:v1:${scope}${String(symbol || '').toUpperCase()}`;
}

function readIndicators(symbol, instanceKey = 'main') {
  const saved = readJson(indicatorStorageKey(symbol, instanceKey), []);
  return Array.isArray(saved) ? saved : [];
}

function readCompareMap() {
  const saved = readJson(COMPARE_MAP_KEY, {});
  return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

function readReplayJournal() {
  const saved = readJson(REPLAY_JOURNAL_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

function writeIndicators(symbol, indicators, instanceKey = 'main') {
  try {
    localStorage.setItem(indicatorStorageKey(symbol, instanceKey), JSON.stringify((indicators || []).slice(0, 50)));
  } catch {
    /* storage full — keep in memory */
  }
}

// The viewport is part of the desk state, not a transient render artefact.
// Persist per pane/symbol/timeframe/type so a reload never refits the chart.
const RANGE_KEY = 'tb:chart-range:v1';
function chartRangeKey(instanceKey, symbol, timeframe, chartType) {
  return `${RANGE_KEY}:${instanceKey || 'main'}:${String(symbol || '').toUpperCase()}:${timeframe || '1h'}:${chartType || 'candle'}`;
}
function readChartRange(key) {
  const saved = readJson(key, null);
  if (!saved || typeof saved !== 'object') return null;
  const from = Number(saved.from);
  const to = Number(saved.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
  return { from, to };
}
function writeChartRange(key, range) {
  if (!key || !range) return;
  const from = Number(range.from);
  const to = Number(range.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return;
  try { localStorage.setItem(key, JSON.stringify({ from, to })); } catch { /* storage full */ }
}

function fmtPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fmtCompact(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });
}

function timeLabel(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  const ms = n > 1e12 ? n : n * 1000;
  return new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isTypingTarget(target) {
  if (!target) return false;
  const tag = String(target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function hexToRgba(hex, alpha) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return `rgba(212,175,55,${alpha})`;
  const n = parseInt(raw, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function themeAccent() {
  try {
    const value = getComputedStyle(document.documentElement).getPropertyValue('--tb-gold').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  } catch {
    /* server / old browser */
  }
  return '#d4af37';
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function symbolName(symbol) {
  return ALL_SYMBOLS.find((item) => item.symbol === String(symbol || '').toUpperCase())?.name || '';
}

function sameBar(left, right) {
  if (!left || !right) return false;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => left[key] === right[key]);
}

// Keep live feeds incremental. A full setData on every refresh destroys the
// series cache and forces the chart to rebuild every bar; update() only
// touches the changed tail.
function applySeriesData(series, next, previous) {
  if (!series) return next;
  if (!previous.length || !next.length || next.length < previous.length || next[0]?.time !== previous[0]?.time) {
    series.setData(next);
    return next;
  }
  // A cached feed can be a few bars behind the series after a symbol or
  // timeframe switch. update() rejects an older tail, so treat that case as
  // a full replacement instead of letting the chart error boundary unmount.
  const nextLastTime = next[next.length - 1]?.time;
  const previousLastTime = previous[previous.length - 1]?.time;
  if (!Number.isFinite(nextLastTime) || !Number.isFinite(previousLastTime) || nextLastTime < previousLastTime) {
    series.setData(next);
    return next;
  }
  if (next.length === previous.length) {
    if (!sameBar(next[next.length - 1], previous[previous.length - 1])) {
      series.update(next[next.length - 1]);
    }
    return next;
  }
  if (next[previous.length - 1]?.time !== previous[previous.length - 1]?.time) {
    series.setData(next);
    return next;
  }
  if (!sameBar(next[previous.length - 1], previous[previous.length - 1])) {
    series.update(next[previous.length - 1]);
  }
  for (let index = previous.length; index < next.length; index += 1) {
    series.update(next[index]);
  }
  return next;
}

function sourceLabel(source) {
  if (source === 'yahoo') return 'Yahoo Finance';
  if (source === 'binance') return 'Binance';
  if (source === 'cnbc') return 'CNBC';
  if (source === 'alphavantage') return 'Alpha Vantage';
  if (source === 'close') return 'Last close';
  if (source === 'unavailable') return 'Unavailable';
  return source || '—';
}

function Modal({ title, onClose, children, wide = false }) {
  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-16 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`max-h-[calc(100vh-5rem)] w-full overflow-y-auto ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl border border-[#d4af37]/25 bg-[#0c0c11] shadow-2xl`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
          <h3 className="text-sm font-bold text-[#f5f5f7]">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-[#8e8e93] hover:text-[#f5f5f7]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

function SettingRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
      <span className="min-w-0 text-xs text-[#f5f5f7]">
        {label}
        {hint ? <span className="mt-0.5 block text-[10px] leading-relaxed text-[#636366]">{hint}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-[#d4af37]' : 'bg-white/10'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

export default function TradingBibleChart({
  symbol = 'BTCUSD',
  timeframe = '1h',
  chartType = 'candle',
  quote = null,
  height = '',
  compact = false,
  hidePicker = true,
  showToolbar = true,
  showDrawingToolbar = true,
  sharedTool = null,
  onSharedToolChange,
  sharedMagnet = null,
  onSharedMagnetChange,
  sharedLocked = null,
  onSharedLockedChange,
  sharedHideDrawings = null,
  onSharedHideDrawingsChange,
  onPaneApi,
  paneIndex = 0,
  allowFullscreen = true,
  paneMode = false,
  instanceKey = 'main',
  onSymbolChange,
  onTimeframeChange,
  onChartTypeChange,
  onSnapshot,
  onShare,
  replaySignal = 0,
  openIndicatorsSignal = 0,
  layout = 'single',
  onLayoutChange,
  focusPanes = [],
  onFocusPaneChange,
  showLegend = true,
  className = '',
  brandHref = '',
  publicMode = false,
  fullscreenSignal = '',
  onFullscreenExit,
  desk = null,
  deskTabs = [],
  deskTab = 'chart',
  onDeskTabChange,
  deskPanel = null,
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [localSymbol, setLocalSymbol] = useState(symbol);
  const [localTimeframe, setLocalTimeframe] = useState(timeframe);
  const [localChartType, setLocalChartType] = useState(chartType);
  useEffect(() => setLocalSymbol(symbol), [symbol]);
  useEffect(() => setLocalTimeframe(timeframe), [timeframe]);
  useEffect(() => setLocalChartType(chartType), [chartType]);

  const activeSymbol = onSymbolChange ? symbol : localSymbol;
  const requestedTimeframe = onTimeframeChange ? timeframe : localTimeframe;
  const activeTimeframe = isKnownTimeframe(requestedTimeframe) ? requestedTimeframe : '1h';
  const activeChartType = onChartTypeChange ? chartType : localChartType;
  // The terminal uses the TradingBible rendering engine only. The TradingView
  // embed is not offered here, so no TradingView logo or attribution link is
  // shown on the terminal display. A licensed white-label build would be the
  // only way to use TradingView's engine without its required branding.
  const availableChartTypes = CHART_TYPES;
  const effectiveType = availableChartTypes.some((type) => type.id === activeChartType) ? activeChartType : 'candle';
  const isTv = false;

  const changeSymbol = useCallback((next) => {
    if (onSymbolChange) onSymbolChange(next);
    else setLocalSymbol(next);
  }, [onSymbolChange]);

  const changeTimeframe = useCallback((next) => {
    if (onTimeframeChange) onTimeframeChange(next);
    else setLocalTimeframe(next);
  }, [onTimeframeChange]);

  const changeChartType = useCallback((next) => {
    if (onChartTypeChange) onChartTypeChange(next);
    else setLocalChartType(next);
  }, [onChartTypeChange]);

  const candleSymbol = isTv ? null : activeSymbol;
  const { candles, status, refresh, source } = useCandles(candleSymbol, activeTimeframe, { limit: 20000, full: true, refreshMs: 15000 });
  // Compare is stored per symbol. A single global value let the ETHUSD pane
  // in a split layout erase the main XAUUSD chart's ETHUSD comparison.
  const [compareMap, setCompareMap] = useState(readCompareMap);
  const [legacyCompare] = useState(() => String(readJson(COMPARE_KEY, '') || '').toUpperCase());
  const compareSymbol = String(compareMap[activeSymbol] ?? legacyCompare).toUpperCase();
  const setCompareSymbol = useCallback((next) => {
    const clean = String(next || '').toUpperCase();
    setCompareMap((previous) => ({ ...previous, [activeSymbol]: clean }));
  }, [activeSymbol]);
  const compareFeedSymbol = compareSymbol && compareSymbol !== activeSymbol ? compareSymbol : null;
  const { candles: compareCandles } = useCandles(isTv ? null : compareFeedSymbol, activeTimeframe, { limit: 2000, full: true, refreshMs: 30000 });
  const dz = useDrawings(activeSymbol, instanceKey);

  const [indicators, setIndicators] = useState(() => readIndicators(symbol, instanceKey));
  const [indicatorSymbol, setIndicatorSymbol] = useState(symbol);
  useEffect(() => {
    setIndicators(readIndicators(activeSymbol, instanceKey));
    setIndicatorSymbol(activeSymbol);
  }, [activeSymbol, instanceKey]);
  useEffect(() => {
    if (indicatorSymbol !== activeSymbol) return;
    writeIndicators(activeSymbol, indicators, instanceKey);
  }, [indicators, activeSymbol, indicatorSymbol, instanceKey]);

  const [settings, setSettings] = useState(readSettings);
  const [glyphSettings, setGlyphSettings] = useState(readGlyphSettings);
  const [glyphPickerOpen, setGlyphPickerOpen] = useState(false);
  const activeGlyphId = glyphIdFromChartType(effectiveType);
  const activeGlyphDefinition = glyphDefinition(effectiveType);
  const activeGlyphSettings = useMemo(
    () => glyphSettingsFor(glyphSettings, activeGlyphId),
    [glyphSettings, activeGlyphId],
  );
  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);
  useEffect(() => {
    writeGlyphSettings(glyphSettings);
  }, [glyphSettings]);
  const updateActiveGlyphSettings = useCallback((patch) => {
    if (!activeGlyphId) return;
    setGlyphSettings((previous) => ({
      ...previous,
      [activeGlyphId]: {
        ...glyphSettingsFor(previous, activeGlyphId),
        ...(patch && typeof patch === 'object' ? patch : {}),
      },
    }));
  }, [activeGlyphId]);
  const resetActiveGlyphSettings = useCallback(() => {
    if (!activeGlyphId) return;
    setGlyphSettings((previous) => ({ ...previous, [activeGlyphId]: defaultGlyphSettings(activeGlyphId) }));
  }, [activeGlyphId]);
  useEffect(() => {
    try { localStorage.setItem(COMPARE_MAP_KEY, JSON.stringify(compareMap)); } catch { /* ignore */ }
  }, [compareMap]);
  useEffect(() => {
    if (compareSymbol && compareSymbol === activeSymbol) setCompareSymbol('');
  }, [activeSymbol, compareSymbol, setCompareSymbol]);

  const [pickerOpen, setPickerOpen] = useState(false);
  useEffect(() => {
    if (openIndicatorsSignal) setPickerOpen(true);
  }, [openIndicatorsSignal]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [objectsOpen, setObjectsOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => Boolean(fullscreenSignal));
  const [focusRailOpen, setFocusRailOpen] = useState(false);
  const [focusRailVisible, setFocusRailVisible] = useState(true);
  const [focusWatchCollapsed, setFocusWatchCollapsed] = useState(false);
  // On a wide desk the watchlist is docked on the left, so the right rail
  // opens on execution. On tablets and phones the tabbed rail starts on the
  // watchlist because it is the only market panel in view.
  const [focusPanel, setFocusPanel] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px)').matches) return 'trade';
    return 'markets';
  });
  const [focusDrawerPanel, setFocusDrawerPanel] = useState('markets');
  const [localTool, setLocalTool] = useState('cursor');
  const tool = sharedTool ?? localTool;
  const setTool = useCallback((next) => {
    if (onSharedToolChange) onSharedToolChange(next);
    else setLocalTool(next);
  }, [onSharedToolChange]);
  const [pending, setPending] = useState([]);
  const [selected, setSelected] = useState(null);
  const [localMagnet, setLocalMagnet] = useState(false);
  const magnet = sharedMagnet ?? localMagnet;
  const setMagnet = useCallback((next) => {
    const value = typeof next === 'function' ? next(sharedMagnet ?? localMagnet) : next;
    if (onSharedMagnetChange) onSharedMagnetChange(value);
    else setLocalMagnet(value);
  }, [localMagnet, onSharedMagnetChange, sharedMagnet]);
  const [localLocked, setLocalLocked] = useState(false);
  const locked = sharedLocked ?? localLocked;
  const setLocked = useCallback((next) => {
    const value = typeof next === 'function' ? next(sharedLocked ?? localLocked) : next;
    if (onSharedLockedChange) onSharedLockedChange(value);
    else setLocalLocked(value);
  }, [localLocked, onSharedLockedChange, sharedLocked]);
  const [localHideDrawings, setLocalHideDrawings] = useState(false);
  const hideDrawings = sharedHideDrawings ?? localHideDrawings;
  const setHideDrawings = useCallback((next) => {
    const value = typeof next === 'function' ? next(sharedHideDrawings ?? localHideDrawings) : next;
    if (onSharedHideDrawingsChange) onSharedHideDrawingsChange(value);
    else setLocalHideDrawings(value);
  }, [localHideDrawings, onSharedHideDrawingsChange, sharedHideDrawings]);
  const [textPrompt, setTextPrompt] = useState(null);
  const [activePaneIndex, setActivePaneIndex] = useState(0);
  const [activePaneApiState, setActivePaneApiState] = useState(null);
  const activePaneIndexRef = useRef(0);
  const paneApisRef = useRef({});
  const paneApiLatestRef = useRef(null);
  const registerPaneApi = useCallback((index, api) => {
    if (api) paneApisRef.current[index] = api;
    else delete paneApisRef.current[index];
    if (index === activePaneIndexRef.current) setActivePaneApiState(api || null);
  }, []);
  const activatePane = useCallback((index) => {
    activePaneIndexRef.current = index;
    setActivePaneIndex(index);
    setActivePaneApiState(paneApisRef.current[index] || null);
  }, []);
  const splitStageActive = fullscreen && deskTab === 'chart' && (layout === 'split' || layout === 'quad');
  useEffect(() => {
    if (!splitStageActive) return;
    activatePane(0);
  }, [splitStageActive, activatePane]);
  const [hover, setHover] = useState(null);
  const [accentTick, setAccentTick] = useState(0);
  const [chartEpoch, setChartEpoch] = useState(0);
  const [toolStyles, setToolStyles] = useState(readToolStyles);
  const [railPanel, setRailPanel] = useState(null);
  const [replayActive, setReplayActive] = useState(false);
  const [replayCursor, setReplayCursor] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [replayJournal, setReplayJournal] = useState(readReplayJournal);
  const visibleCandles = useMemo(() => {
    if (!replayActive) return candles;
    const cursor = replayCursor > 0 ? replayCursor : candles.length;
    return candles.slice(0, Math.max(1, Math.min(cursor, candles.length)));
  }, [candles, replayActive, replayCursor]);
  const selectedDrawing = selected ? dz.drawings.find((drawing) => drawing.id === selected) : null;
  const activeToolStyle = styleForTool(toolStyles, tool);
  const selectedToolStyle = selectedDrawing
    ? { ...activeToolStyle, ...selectedDrawing }
    : null;

  useEffect(() => {
    try { localStorage.setItem(TOOL_STYLE_KEY, JSON.stringify(toolStyles)); } catch { /* ignore */ }
  }, [toolStyles]);

  const wrapRef = useRef(null);
  const chartApi = useRef(null);
  const mainSeries = useRef(null);
  const volSeries = useRef(null);
  const compareSeries = useRef(null);
  const overlaySeries = useRef([]);
  const subPanes = useRef([]);
  const watermark = useRef(null);
  const lastPriceLine = useRef(null);
  const lastView = useRef('');
  const rangeKeyRef = useRef('');
  const rangeSaveTimer = useRef(null);
  const hoverTime = useRef(null);
  const primitiveRef = useRef(null);
  const drawingsRef = useRef(dz.drawings);
  const selectedRef = useRef(null);
  const previewRef = useRef(null);
  const hoveredHandleRef = useRef(null);
  const hoveredDrawingRef = useRef(null);
  const lockedRef = useRef(false);
  const hideDrawingsRef = useRef(false);
  const timeframeRef = useRef(activeTimeframe);
  // Replay hides the future from every consumer of the feed, including
  // drawings, zoom limits and the last-price line. The ref therefore tracks
  // the visible slice rather than the raw feed.
  const candlesRef = useRef(visibleCandles);
  const mainDataRef = useRef([]);
  const volDataRef = useRef([]);
  const dataKeyRef = useRef('');

  useEffect(() => {
    if (!fullscreenSignal) return;
    // Enter the immersive deck, but never refit here. The saved viewport is
    // restored by the data effect below; a reload must keep the trader's zoom.
    setFullscreen(true);
  }, [fullscreenSignal]);

  useEffect(() => {
    if (!fullscreen) {
      setFocusRailOpen(false);
      setFocusRailVisible(true);
      setFocusWatchCollapsed(false);
    }
  }, [fullscreen]);

  useEffect(() => {
    const bump = () => setAccentTick((value) => value + 1);
    window.addEventListener('tb:theme-changed', bump);
    return () => window.removeEventListener('tb:theme-changed', bump);
  }, []);

  useEffect(() => {
    setSelected(null);
    setPending([]);
    setTool('cursor');
    previewRef.current = null;
    primitiveRef.current?.requestUpdate();
    lastView.current = '';
  }, [activeSymbol]);

  useEffect(() => {
    drawingsRef.current = dz.drawings;
    primitiveRef.current?.requestUpdate();
  }, [dz.drawings]);

  useEffect(() => {
    selectedRef.current = selected;
    primitiveRef.current?.requestUpdate();
  }, [selected]);

  useEffect(() => {
    lockedRef.current = locked;
    hideDrawingsRef.current = hideDrawings;
    primitiveRef.current?.requestUpdate();
  }, [hideDrawings, locked]);

  useEffect(() => {
    timeframeRef.current = activeTimeframe;
    primitiveRef.current?.requestUpdate();
  }, [activeTimeframe]);

  useEffect(() => {
    candlesRef.current = visibleCandles;
  }, [visibleCandles]);

  // The focus deck unmounts the single-chart host when the trader opens a
  // split layout or a desk panel. The chart engine must follow the host out
  // of the DOM and rebuild when it returns; otherwise the new host div stays
  // empty because the effect dependencies have not changed.
  const chartHostVisible = !fullscreen || (deskTab === 'chart' && layout === 'single');

  // Build the chart canvas. Rebuilt only when the engine, theme or fullscreen
  // host changes; data, indicators and settings update in place.
  useEffect(() => {
    if (isTv || !wrapRef.current || !chartHostVisible) return undefined;
    const el = wrapRef.current;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { color: 'transparent' },
        textColor: isLight ? '#6e6e73' : '#8e8e93',
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        // The library's TradingView attribution mark is not shown on the
        // terminal. Its required NOTICE attribution and TradingView link are
        // published on /terms#third-party-notices instead.
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: isLight ? 'rgba(60,60,67,0.08)' : 'rgba(255,255,255,0.055)' },
        horzLines: { color: isLight ? 'rgba(60,60,67,0.08)' : 'rgba(255,255,255,0.055)' },
      },
      rightPriceScale: {
        borderColor: isLight ? 'rgba(60,60,67,0.20)' : 'rgba(84,84,88,0.58)',
        scaleMargins: { top: 0.10, bottom: 0.16 },
      },
      timeScale: {
        borderColor: isLight ? 'rgba(60,60,67,0.20)' : 'rgba(84,84,88,0.58)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 6,
        barSpacing: 8,
      },
      crosshair: { mode: CrosshairMode.Magnet },
    });
    chartApi.current = chart;
    rangeKeyRef.current = chartRangeKey(instanceKey, activeSymbol, activeTimeframe, effectiveType);
    const saveRange = (range) => {
      if (!range || !rangeKeyRef.current) return;
      clearTimeout(rangeSaveTimer.current);
      rangeSaveTimer.current = setTimeout(() => writeChartRange(rangeKeyRef.current, range), 180);
    };
    try { chart.timeScale().subscribeVisibleLogicalRangeChange(saveRange); } catch { /* older engine */ }
    mainDataRef.current = [];
    volDataRef.current = [];
    dataKeyRef.current = '';

    const accent = themeAccent();
    let series;
    if (effectiveType === 'area') {
      series = chart.addSeries(AreaSeries, {
        lineColor: accent,
        topColor: hexToRgba(accent, 0.35),
        bottomColor: hexToRgba(accent, 0.02),
        lineWidth: 2,
      });
    } else if (effectiveType === 'line') {
      series = chart.addSeries(LineSeries, { color: accent, lineWidth: 2 });
    } else if (effectiveType === 'bar') {
      series = chart.addSeries(BarSeries, { upColor: '#3ddc97', downColor: '#ff5c7a' });
    } else if (effectiveType === 'baseline') {
      series = chart.addSeries(BaselineSeries, {
        baseValue: { type: 'price', price: 0 },
        topLineColor: '#3ddc97',
        topFillColor1: 'rgba(61,220,151,0.25)',
        topFillColor2: 'rgba(61,220,151,0.02)',
        bottomLineColor: '#ff5c7a',
        bottomFillColor1: 'rgba(255,92,122,0.02)',
        bottomFillColor2: 'rgba(255,92,122,0.25)',
        lineWidth: 2,
      });
    } else if (effectiveType === 'hollow') {
      series = chart.addSeries(CandlestickSeries, {
        upColor: 'rgba(0,0,0,0)',
        downColor: '#ff5c7a',
        borderVisible: true,
        borderUpColor: '#3ddc97',
        borderDownColor: '#ff5c7a',
        wickUpColor: '#3ddc97',
        wickDownColor: '#ff5c7a',
      });
    } else if (isGlyphChartType(effectiveType)) {
      const glyphId = glyphIdFromChartType(effectiveType);
      series = chart.addCustomSeries(new GlyphPaneView(glyphId), {
        glyphId,
        ...defaultGlyphSettings(glyphId),
        color: accent,
        upColor: '#3ddc97',
        downColor: '#ff5c7a',
        neutralColor: accent,
        priceLineVisible: false,
        lastValueVisible: false,
      });
    } else {
      series = chart.addSeries(CandlestickSeries, {
        upColor: '#3ddc97',
        downColor: '#ff5c7a',
        borderVisible: false,
        wickUpColor: '#3ddc97',
        wickDownColor: '#ff5c7a',
      });
    }
    mainSeries.current = series;

    const primitive = new DrawingPrimitive(() => ({
      drawings: drawingsRef.current,
      selectedId: selectedRef.current,
      preview: previewRef.current,
      hoveredHandle: hoveredHandleRef.current,
      hoveredDrawing: hoveredDrawingRef.current,
      locked: lockedRef.current,
      hide: hideDrawingsRef.current,
      accent: themeAccent(),
      isLight,
      candles: candlesRef.current,
      timeframeMinutes: timeframeMinutes(timeframeRef.current) || 1,
      formatPrice: fmtPrice,
    }));
    primitiveRef.current = primitive;
    try {
      series.attachPrimitive(primitive);
    } catch {
      primitiveRef.current = null;
    }

    const vol = chart.addSeries(HistogramSeries, {
      priceScaleId: 'vol',
      priceFormat: { type: 'volume' },
      priceLineVisible: false,
      lastValueVisible: false,
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    volSeries.current = vol;

    try {
      watermark.current = createTextWatermark(chart.panes()[0], {
        horzAlign: 'center',
        vertAlign: 'center',
        lines: [{
          text: 'TRADINGBIBLE',
          color: isLight ? 'rgba(35,45,60,0.045)' : 'rgba(231,198,107,0.045)',
          fontSize: compact ? 30 : 46,
          fontStyle: '600',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        }],
      });
    } catch {
      watermark.current = null;
    }

    const onCrosshair = (param) => {
      if (!param?.time || !param?.point) {
        hoverTime.current = null;
        setHover(null);
        return;
      }
      if (hoverTime.current === param.time) return;
      hoverTime.current = param.time;
      const data = param.seriesData?.get(series);
      if (!data) {
        setHover(null);
        return;
      }
      const volume = param.seriesData?.get(vol);
      setHover({
        time: param.time,
        open: data.open,
        high: data.high,
        low: data.low,
        close: data.close,
        value: data.value,
        volume: volume?.value,
      });
    };
    chart.subscribeCrosshairMove(onCrosshair);

    // Signal the settings effect to re-apply user colours, grid and scale
    // options to the freshly-created series. The chart itself is not rebuilt.
    setChartEpoch((value) => value + 1);

    return () => {
      clearTimeout(rangeSaveTimer.current);
      try { chart.timeScale().unsubscribeVisibleLogicalRangeChange(saveRange); } catch { /* ignore */ }
      try { series.detachPrimitive(primitive); } catch { /* ignore */ }
      primitiveRef.current = null;
      try { watermark.current?.detach(); } catch { /* ignore */ }
      chart.remove();
      chartApi.current = null;
      mainSeries.current = null;
      volSeries.current = null;
      compareSeries.current = null;
      overlaySeries.current = [];
      subPanes.current = [];
      watermark.current = null;
      lastPriceLine.current = null;
      lastView.current = '';
    };
  }, [effectiveType, isLight, accentTick, compact, isTv, fullscreen, instanceKey, chartHostVisible]);

  // Push price data, volume, compare overlay, indicators and the last-price
  // line whenever the feed changes. The main viewport is fitted once per
  // symbol/timeframe/type; live ticks never yank the trader's zoom.
  useEffect(() => {
    const chart = chartApi.current;
    const series = mainSeries.current;
    if (!chart || !series) return;
    if (!visibleCandles.length) {
      // The feed clears its candles on symbol/interval changes. Clear the
      // canvas too, otherwise a failed or empty request leaves the previous
      // instrument's prices under the new label.
      try { series.setData([]); } catch { /* ignore */ }
      try { volSeries.current?.setData([]); } catch { /* ignore */ }
      mainDataRef.current = [];
      volDataRef.current = [];
      dataKeyRef.current = '';
      if (compareSeries.current) {
        try { chart.removeSeries(compareSeries.current); } catch { /* ignore */ }
        compareSeries.current = null;
      }
      overlaySeries.current.forEach((item) => { try { chart.removeSeries(item); } catch { /* ignore */ } });
      subPanes.current.forEach((item) => { try { chart.removeSeries(item); } catch { /* ignore */ } });
      overlaySeries.current = [];
      subPanes.current = [];
      for (let i = chart.panes().length - 1; i >= 1; i -= 1) {
        try { chart.removePane(i); } catch { /* ignore */ }
      }
      if (lastPriceLine.current) {
        try { series.removePriceLine(lastPriceLine.current); } catch { /* ignore */ }
        lastPriceLine.current = null;
      }
      lastView.current = '';
      return;
    }

    const clean = visibleCandles.filter((candle) => [candle.open, candle.high, candle.low, candle.close]
      .every((value) => Number.isFinite(Number(value)) && Number(value) > 0));
    if (!clean.length) return;

    const data = clean.map((candle) => ({
      time: Math.floor(candle.time / 1000),
      open: Number(candle.open),
      high: Number(candle.high),
      low: Number(candle.low),
      close: Number(candle.close),
    }));

    const glyphKey = activeGlyphDefinition
      ? `${activeGlyphId}:${JSON.stringify(activeGlyphSettings)}`
      : '';
    const dataKey = `${activeSymbol}|${activeTimeframe}|${effectiveType}|${glyphKey}`;
    if (dataKeyRef.current !== dataKey) {
      dataKeyRef.current = dataKey;
      mainDataRef.current = [];
      volDataRef.current = [];
    }
    const nextMain = activeGlyphDefinition
      ? buildGlyphData(clean, activeGlyphId, activeGlyphSettings)
      : effectiveType === 'candle' || effectiveType === 'hollow' || effectiveType === 'bar'
        ? data
        : data.map((item) => ({ time: item.time, value: item.close }));
    mainDataRef.current = applySeriesData(series, nextMain, mainDataRef.current);

    const last = Number(clean[clean.length - 1].close);
    const precision = last >= 1000 ? 2 : last >= 1 ? 4 : 6;
    series.applyOptions({
      priceFormat: { type: 'price', precision, minMove: 1 / (10 ** precision) },
      priceLineVisible: false,
    });
    if (effectiveType === 'baseline') {
      series.applyOptions({ baseValue: { type: 'price', price: data[0].value ?? data[0].close } });
    }

    const nextVolume = clean.map((candle) => ({
      time: Math.floor(candle.time / 1000),
      value: Number(candle.volume) || 0,
      color: Number(candle.close) >= Number(candle.open) ? 'rgba(61,220,151,0.35)' : 'rgba(255,92,122,0.35)',
    }));
    volDataRef.current = applySeriesData(volSeries.current, nextVolume, volDataRef.current);

    if (compareSeries.current) {
      try { chart.removeSeries(compareSeries.current); } catch { /* ignore */ }
      compareSeries.current = null;
    }
    if (compareSymbol && compareSymbol !== activeSymbol && compareCandles.length) {
      const compareMap = new Map(compareCandles.map((candle) => [Math.floor(candle.time / 1000), Number(candle.close)]));
      const firstMain = Number(clean[0].close);
      const firstCompare = Number(compareCandles.find((candle) => Number(candle.close) > 0)?.close);
      if (firstMain > 0 && firstCompare > 0) {
        const compareData = clean.map((candle) => {
          const value = compareMap.get(Math.floor(candle.time / 1000));
          if (value == null || !Number.isFinite(value)) return null;
          return { time: Math.floor(candle.time / 1000), value: (value / firstCompare) * firstMain };
        }).filter(Boolean);
        if (compareData.length) {
          compareSeries.current = chart.addSeries(LineSeries, {
            color: '#60a5fa',
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,
            title: compareSymbol,
          }, 0);
          compareSeries.current.setData(compareData);
        }
      }
    }

    overlaySeries.current.forEach((item) => { try { chart.removeSeries(item); } catch { /* ignore */ } });
    subPanes.current.forEach((item) => { try { chart.removeSeries(item); } catch { /* ignore */ } });
    overlaySeries.current = [];
    subPanes.current = [];
    // Remove empty sub-panes left behind by removed indicators. Pane 0 owns
    // price and volume and must survive.
    for (let i = chart.panes().length - 1; i >= 1; i -= 1) {
      try { chart.removePane(i); } catch { /* ignore */ }
    }

    const times = clean.map((candle) => Math.floor(candle.time / 1000));
    let paneIndex = 1;
    indicators.forEach((indicator) => {
      const def = INDICATOR_DEFS[indicator.type];
      if (!def) return;
      let output;
      try {
        output = def.compute(clean, { ...def.defaults, ...indicator.params });
      } catch {
        return;
      }
      if (!output) return;
      const pane = def.pane === 'price' ? 0 : paneIndex++;
      Object.entries(output).forEach(([key, values]) => {
        if (!Array.isArray(values)) return;
        const lineData = values.map((value, index) => (
          value == null ? null : { time: times[index], value: Number(value) }
        )).filter(Boolean);
        if (!lineData.length) return;
        const line = chart.addSeries(LineSeries, {
          color: indicator.color || def.color,
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          title: key,
        }, pane);
        line.setData(lineData);
        if (pane === 0) overlaySeries.current.push(line);
        else subPanes.current.push(line);
      });
      if (pane > 0) {
        try { chart.panes()[pane]?.setHeight(compact ? 66 : 96); } catch { /* ignore */ }
      }
    });

    if (lastPriceLine.current) {
      try { series.removePriceLine(lastPriceLine.current); } catch { /* ignore */ }
      lastPriceLine.current = null;
    }
    lastPriceLine.current = series.createPriceLine({
      price: last,
      color: Number(clean[clean.length - 1].close) >= Number(clean[clean.length - 1].open) ? '#3ddc97' : '#ff5c7a',
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      lineVisible: true,
      title: 'Last',
    });

    const viewKey = `${activeSymbol}-${activeTimeframe}-${effectiveType}`;
    if (viewKey !== lastView.current && data.length > 10) {
      lastView.current = viewKey;
      rangeKeyRef.current = chartRangeKey(instanceKey, activeSymbol, activeTimeframe, effectiveType);
      const saved = readChartRange(rangeKeyRef.current);
      try {
        if (saved && saved.to <= data.length + 24) {
          const from = Math.max(0, saved.from);
          const to = Math.max(from + 10, Math.min(data.length + 12, saved.to));
          chart.timeScale().setVisibleLogicalRange({ from, to });
        } else {
          // First visit only: fullscreen opens on the loaded context for
          // candles, while embedded charts start with a readable window.
          // Glyphs are objects, not pixels; opening all 20,000 bars collapses
          // them to hairlines, so every glyph gets a readable object window.
          // Once the trader moves it, the saved range above wins on reload.
          const visibleBars = activeGlyphDefinition
            ? activeGlyphDefinition.id === 'wave' ? 40 : 56
            : fullscreen ? data.length : 120;
          chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, data.length - visibleBars), to: data.length + 7 });
        }
      } catch { /* ignore */ }
    }
    try {
      chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.12, bottom: settings.showVolume ? 0.18 : 0.08 } });
    } catch { /* ignore */ }
  }, [visibleCandles, compareCandles, compareSymbol, indicators, effectiveType, activeSymbol, activeTimeframe, activeGlyphId, activeGlyphDefinition, activeGlyphSettings, compact, settings.showVolume, chartEpoch, fullscreen, instanceKey]);

  // Apply display settings in place so toggling them never resets zoom.
  useEffect(() => {
    const chart = chartApi.current;
    if (!chart) return;
    chart.applyOptions({
      grid: {
        vertLines: { visible: settings.showGrid },
        horzLines: { visible: settings.showGrid },
      },
      crosshair: { mode: settings.crosshair === 'magnet' ? CrosshairMode.Magnet : CrosshairMode.Normal },
    });
    try {
      chart.priceScale('right').applyOptions({
        mode: settings.scale === 'log' ? PriceScaleMode.Logarithmic : settings.scale === 'percent' ? PriceScaleMode.Percentage : PriceScaleMode.Normal,
        scaleMargins: { top: 0.12, bottom: settings.showVolume ? 0.18 : 0.08 },
      });
    } catch { /* ignore */ }
    try { watermark.current?.applyOptions({ visible: settings.showWatermark }); } catch { /* ignore */ }
    try { volSeries.current?.applyOptions({ visible: settings.showVolume }); } catch { /* ignore */ }
    const series = mainSeries.current;
    if (series) {
      if (effectiveType === 'bar') {
        series.applyOptions({
          upColor: settings.upColor,
          downColor: settings.downColor,
        });
      } else if (effectiveType === 'candle' || effectiveType === 'hollow') {
        series.applyOptions({
          upColor: effectiveType === 'hollow' ? 'rgba(0,0,0,0)' : settings.upColor,
          downColor: settings.downColor,
          borderVisible: effectiveType === 'hollow',
          borderUpColor: settings.upColor,
          borderDownColor: settings.downColor,
          wickUpColor: settings.upColor,
          wickDownColor: settings.downColor,
        });
      } else if (effectiveType === 'area') {
        series.applyOptions({
          lineColor: settings.lineColor,
          topColor: hexToRgba(settings.lineColor, 0.35),
          bottomColor: hexToRgba(settings.lineColor, 0.02),
        });
      } else if (effectiveType === 'baseline') {
        series.applyOptions({
          topLineColor: settings.upColor,
          bottomLineColor: settings.downColor,
          topFillColor1: hexToRgba(settings.upColor, 0.25),
          topFillColor2: hexToRgba(settings.upColor, 0.02),
          bottomFillColor1: hexToRgba(settings.downColor, 0.02),
          bottomFillColor2: hexToRgba(settings.downColor, 0.25),
        });
      } else if (isGlyphChartType(effectiveType)) {
        series.applyOptions({
          glyphId: activeGlyphId,
          upColor: settings.upColor,
          downColor: settings.downColor,
          neutralColor: settings.lineColor,
          ...activeGlyphSettings,
        });
      } else {
        series.applyOptions({ color: settings.lineColor });
      }
    }
    try {
      lastPriceLine.current?.applyOptions({
        lineVisible: settings.showLastPrice,
        axisLabelVisible: settings.showLastPrice,
      });
    } catch { /* ignore */ }
  }, [settings, effectiveType, chartEpoch, activeGlyphId, activeGlyphSettings]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [fullscreen]);

  const removeSelected = useCallback(() => {
    if (!selected) return;
    dz.update((previous) => previous.filter((drawing) => drawing.id !== selected));
    setSelected(null);
  }, [selected, dz]);

  const updateDrawingStyle = useCallback((patch) => {
    if (selectedDrawing && !locked) {
      dz.update((previous) => previous.map((drawing) => (
        drawing.id === selectedDrawing.id ? { ...drawing, ...patch } : drawing
      )));
      return;
    }
    if (tool === 'cursor') return;
    setToolStyles((previous) => ({
      ...previous,
      [tool]: { ...styleForTool(previous, tool), ...patch },
    }));
  }, [dz, locked, selectedDrawing, tool]);

  const resetDrawingStyle = useCallback(() => {
    if (selectedDrawing && !locked) {
      dz.update((previous) => previous.map((drawing) => (
        drawing.id === selectedDrawing.id ? { ...drawing, ...DEFAULT_TOOL_STYLE } : drawing
      )));
      return;
    }
    if (tool === 'cursor') return;
    setToolStyles((previous) => ({ ...previous, [tool]: { ...DEFAULT_TOOL_STYLE } }));
  }, [dz, locked, selectedDrawing, tool]);

  const useSelectedAsDefault = useCallback(() => {
    if (!selectedDrawing) return;
    setToolStyles((previous) => ({
      ...previous,
      [selectedDrawing.type]: {
        color: selectedDrawing.color || DEFAULT_TOOL_STYLE.color,
        lineWidth: selectedDrawing.lineWidth || DEFAULT_TOOL_STYLE.lineWidth,
        lineStyle: selectedDrawing.lineStyle || DEFAULT_TOOL_STYLE.lineStyle,
        fillOpacity: selectedDrawing.fillOpacity ?? DEFAULT_TOOL_STYLE.fillOpacity,
        fontSize: selectedDrawing.fontSize || DEFAULT_TOOL_STYLE.fontSize,
      },
    }));
  }, [selectedDrawing]);

  const duplicateSelected = useCallback(() => {
    if (!selectedDrawing || locked) return;
    const next = {
      ...selectedDrawing,
      id: uid(),
      points: (selectedDrawing.points || []).map((point) => ({ ...point })),
    };
    dz.update((previous) => [...previous, next]);
    setSelected(next.id);
  }, [dz, locked, selectedDrawing]);

  const moveSelectedLayer = useCallback((direction) => {
    if (!selectedDrawing || locked) return;
    dz.update((previous) => {
      const index = previous.findIndex((drawing) => drawing.id === selectedDrawing.id);
      if (index < 0) return previous;
      const next = [...previous];
      const [item] = next.splice(index, 1);
      const target = direction === 'front' ? next.length : 0;
      next.splice(target, 0, item);
      return next;
    });
  }, [dz, locked, selectedDrawing]);

  const resetView = useCallback(() => {
    try {
      localStorage.removeItem(chartRangeKey(instanceKey, activeSymbol, activeTimeframe, effectiveType));
    } catch { /* ignore */ }
    try { chartApi.current?.timeScale().fitContent(); } catch { /* ignore */ }
  }, [instanceKey, activeSymbol, activeTimeframe, effectiveType]);

  const zoomView = useCallback((factor) => {
    const scale = chartApi.current?.timeScale();
    if (!scale) return;
    try {
      const range = scale.getVisibleLogicalRange();
      if (!range) return;
      const span = Math.max(10, range.to - range.from);
      const center = (range.from + range.to) / 2;
      const maxSpan = Math.max(30, candlesRef.current.length + 12);
      const nextSpan = Math.min(maxSpan, Math.max(10, span * factor));
      let from = center - nextSpan / 2;
      let to = center + nextSpan / 2;
      if (from < 0) {
        to -= from;
        from = 0;
      }
      scale.setVisibleLogicalRange({ from, to });
    } catch { /* ignore */ }
  }, []);

  const zoomOutView = useCallback(() => zoomView(1.6), [zoomView]);
  const zoomInView = useCallback(() => zoomView(0.62), [zoomView]);

  const toggleFullscreen = useCallback(() => {
    lastView.current = '';
    const next = !fullscreen;
    setFullscreen(next);
    if (!next) onFullscreenExit?.();
  }, [fullscreen, onFullscreenExit]);

  const undo = useCallback(() => {
    dz.undo();
    setSelected(null);
  }, [dz]);

  const redo = useCallback(() => {
    dz.redo();
    setSelected(null);
  }, [dz]);

  const clearAll = useCallback(() => {
    if (!dz.drawings.length) return;
    if (window.confirm('Clear all drawings for this symbol?')) {
      dz.update([]);
      setSelected(null);
    }
  }, [dz]);

  const submitText = useCallback(() => {
    const text = String(textPrompt?.value || '').trim();
    if (!text || !textPrompt?.point) {
      setTextPrompt(null);
      setTool('cursor');
      return;
    }
    const id = uid();
    dz.update((previous) => [...previous, {
      ...styleForTool(toolStyles, 'text'),
      id,
      type: 'text',
      text,
      points: [textPrompt.point],
    }]);
    setSelected(id);
    setTextPrompt(null);
    setTool('cursor');
  }, [textPrompt, dz, toolStyles]);

  const { cancelInteraction, finishPath } = useDrawingInteraction({
    wrapRef,
    chartRef: chartApi,
    seriesRef: mainSeries,
    primitiveRef,
    drawingsRef,
    selected,
    setSelected,
    tool,
    setTool,
    pending,
    setPending,
    locked,
    hideDrawings,
    magnet,
    candlesRef,
    updateDrawings: dz.update,
    setTextPrompt,
    accent: themeAccent(),
    defaultStyle: activeToolStyle,
    timeframeMinutes: timeframeMinutes(activeTimeframe) || 1,
    previewRef,
    hoveredHandleRef,
    hoveredDrawingRef,
  });

  const saveTemplate = useCallback(async () => {
    const name = window.prompt('Template name:');
    if (!name) return;
    const shared = window.confirm('Share this template with other users?');
    try {
      await dz.saveTemplate(name, shared);
    } catch {
      /* cloud save is best-effort; the live drawing set is already local */
    }
  }, [dz]);

  const exportPng = useCallback(() => {
    const chart = chartApi.current;
    if (!chart) return;
    try {
      const canvas = chart.takeScreenshot();
      const link = document.createElement('a');
      link.download = `${activeSymbol}-${activeTimeframe}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      /* export is best-effort */
    }
  }, [activeSymbol, activeTimeframe]);

  const handleSnapshot = useCallback(() => {
    if (onSnapshot) onSnapshot();
    else exportPng();
  }, [onSnapshot, exportPng]);

  const handleShare = useCallback(async () => {
    if (onShare) {
      await onShare();
      return;
    }
    const base = '/app/terminal';
    const url = `${window.location.origin}${base}?symbol=${encodeURIComponent(activeSymbol)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard may be unavailable */
    }
  }, [onShare, activeSymbol, publicMode]);

  // ── In-chart replay ───────────────────────────────────────────────────
  // Replay is a chart mode. The feed is sliced to the cursor, so the future
  // never leaks into the canvas, indicators, drawings or the last-price line.
  const defaultReplayCursor = useCallback((total) => (
    Math.max(2, total - Math.min(300, Math.max(80, Math.floor(total * 0.2))))
  ), []);

  const startReplay = useCallback(() => {
    const total = candles.length;
    if (!total) return;
    lastView.current = '';
    setReplayCursor((current) => (current > 1 && current < total ? current : defaultReplayCursor(total)));
    setReplayActive(true);
    setReplayPlaying(false);
    setActionsOpen(false);
    setRailPanel(null);
    setPickerOpen(false);
    setSettingsOpen(false);
  }, [candles.length, defaultReplayCursor]);

  const exitReplay = useCallback(() => {
    lastView.current = '';
    setReplayPlaying(false);
    setReplayActive(false);
  }, []);

  const toggleReplay = useCallback(() => {
    if (replayActive) exitReplay();
    else startReplay();
  }, [replayActive, exitReplay, startReplay]);

  const stepReplay = useCallback((delta) => {
    setReplayPlaying(false);
    setReplayCursor((current) => {
      const value = current > 1 ? current : candles.length;
      return Math.max(2, Math.min(candles.length, value + delta));
    });
  }, [candles.length]);

  const seekReplay = useCallback((value) => {
    if (!Number.isFinite(value)) return;
    setReplayPlaying(false);
    setReplayCursor(Math.max(2, Math.min(candles.length, Math.round(value))));
  }, [candles.length]);

  const restartReplay = useCallback(() => {
    if (!candles.length) return;
    setReplayPlaying(false);
    setReplayCursor(defaultReplayCursor(candles.length));
  }, [candles.length, defaultReplayCursor]);

  const toggleReplayPlay = useCallback(() => {
    if (!replayActive) {
      startReplay();
      return;
    }
    if (replayPlaying) {
      setReplayPlaying(false);
      return;
    }
    if (replayCursor >= candles.length) setReplayCursor(defaultReplayCursor(candles.length));
    setReplayPlaying(true);
  }, [replayActive, replayPlaying, replayCursor, candles.length, startReplay, defaultReplayCursor]);

  const simReplayTrade = useCallback((side) => {
    const last = visibleCandles[visibleCandles.length - 1];
    if (!last) return;
    const entry = {
      id: `${Date.now()}`,
      symbol: activeSymbol,
      timeframe: activeTimeframe,
      side,
      price: Number(last.close),
      time: last.time || Date.now(),
      practice: true,
    };
    setReplayJournal((previous) => {
      const next = [entry, ...(Array.isArray(previous) ? previous : [])].slice(0, 100);
      try { localStorage.setItem(REPLAY_JOURNAL_KEY, JSON.stringify(next)); } catch { /* storage is best-effort */ }
      return next;
    });
  }, [visibleCandles, activeSymbol, activeTimeframe]);

  const clearReplayJournal = useCallback(() => {
    setReplayJournal([]);
    try { localStorage.removeItem(REPLAY_JOURNAL_KEY); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!replayActive || !replayPlaying || !candles.length) return undefined;
    const delay = Math.max(160, Math.round(820 / replaySpeed));
    const id = window.setInterval(() => {
      setReplayCursor((current) => Math.min(candles.length, current + 1));
    }, delay);
    return () => window.clearInterval(id);
  }, [replayActive, replayPlaying, replaySpeed, candles.length]);

  useEffect(() => {
    if (replayActive && replayCursor >= candles.length) setReplayPlaying(false);
  }, [replayActive, replayCursor, candles.length]);

  useEffect(() => {
    setReplayActive(false);
    setReplayPlaying(false);
    setReplayCursor(0);
  }, [activeSymbol, activeTimeframe]);

  // Deep links such as /app/terminal?view=replay open the chart in replay mode
  // once the feed has candles. The signal is consumed once per navigation.
  const handledReplaySignal = useRef(0);
  useEffect(() => {
    if (!replaySignal || replaySignal === handledReplaySignal.current || !candles.length) return;
    handledReplaySignal.current = replaySignal;
    startReplay();
  }, [replaySignal, candles.length, startReplay]);

  // Keep the replay playhead at the right edge while the user steps through
  // candles. This is scoped to replay so live-chart zoom is never disturbed.
  useEffect(() => {
    if (!replayActive || !visibleCandles.length) return undefined;
    const frame = requestAnimationFrame(() => {
      const chart = chartApi.current;
      if (!chart) return;
      // The chart drops invalid OHLC rows, so its logical index space is
      // the clean series length, not the raw visible-candle count. Using the
      // raw count pushed the replay viewport past the last valid bar and
      // left the canvas blank on long histories with provider gaps.
      const chartBars = Math.max(1, mainDataRef.current.length || visibleCandles.length);
      const width = Math.max(30, Math.min(150, chartBars));
      try {
        chart.timeScale().setVisibleLogicalRange({
          from: Math.max(0, chartBars - width),
          to: chartBars + 4,
        });
      } catch { /* the chart may still be rebuilding */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [replayActive, replayCursor, visibleCandles.length]);

  useEffect(() => {
    const onKey = (event) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === 'Escape') {
        if (railPanel) { setRailPanel(null); return; }
        if (textPrompt) { setTextPrompt(null); setTool('cursor'); return; }
        if (pickerOpen) { setPickerOpen(false); return; }
        if (glyphPickerOpen) { setGlyphPickerOpen(false); return; }
        if (settingsOpen) { setSettingsOpen(false); return; }
        if (objectsOpen) { setObjectsOpen(false); return; }
        if (templatesOpen) { setTemplatesOpen(false); return; }
        if (actionsOpen) { setActionsOpen(false); return; }
        if (pending.length || tool !== 'cursor') {
          cancelInteraction();
          setTool('cursor');
          return;
        }
        if (replayActive) { exitReplay(); return; }
      }
      // Replay transport works from the chart surface as well as the bar:
      // Space toggles play, arrows step one candle, R restarts.
      if (replayActive) {
        if (event.key === ' ' || event.code === 'Space') {
          event.preventDefault();
          toggleReplayPlay();
          return;
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          stepReplay(-1);
          return;
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          stepReplay(1);
          return;
        }
        if (event.key.toLowerCase() === 'r' && !event.metaKey && !event.ctrlKey) {
          event.preventDefault();
          restartReplay();
          return;
        }
      }
      if (event.key === 'Enter' && tool === 'path') {
        event.preventDefault();
        finishPath();
        return;
      }
      if (event.key === 'Enter' && selectedDrawing && !locked) {
        event.preventDefault();
        setRailPanel('style');
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selected && !locked) {
        event.preventDefault();
        removeSelected();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [railPanel, textPrompt, pickerOpen, glyphPickerOpen, settingsOpen, objectsOpen, templatesOpen, actionsOpen, pending, tool, fullscreen, selected, selectedDrawing, locked, removeSelected, undo, redo, cancelInteraction, finishPath, toggleFullscreen, replayActive, exitReplay, toggleReplayPlay, stepReplay, restartReplay]);

  const lastCandle = visibleCandles.length ? visibleCandles[visibleCandles.length - 1] : null;
  const quotePrice = Number(quote?.price);
  // While replay is active the live quote belongs to the future. The chart
  // price, change, legend and last-price line must all resolve from the
  // replay cursor instead.
  const displayPrice = replayActive
    ? (lastCandle ? Number(lastCandle.close) : null)
    : (Number.isFinite(quotePrice) && quotePrice > 0 ? quotePrice : (lastCandle ? Number(lastCandle.close) : null));
  const rawQuoteChange = quote?.changePercent;
  const quoteChange = rawQuoteChange == null || rawQuoteChange === ''
    ? NaN
    : Number(String(rawQuoteChange).replace('%', ''));
  const previousClose = visibleCandles.length > 1 ? Number(visibleCandles[visibleCandles.length - 2].close) : NaN;
  const computedChange = Number.isFinite(previousClose) && previousClose > 0 && lastCandle
    ? ((Number(lastCandle.close) - previousClose) / previousClose) * 100
    : null;
  const displayChange = replayActive
    ? computedChange
    : (Number.isFinite(quoteChange) ? quoteChange : computedChange);
  const up = (displayChange ?? 0) >= 0;
  const hovered = hover || lastCandle;
  const showNoFeed = quote?.source === 'unavailable' || source === 'unavailable';
  const showClosed = source === 'close' || quote?.source === 'close';
  const showDelayed = !showNoFeed && !showClosed && (
    quote?.delayed === true && quote?.live !== true
    || source === 'yahoo'
    || source === 'alphavantage'
  );
  const feedState = showNoFeed
    ? 'unavailable'
    : showClosed
      ? 'closed'
      : showDelayed
        ? 'delayed'
        : status === 'live'
          ? 'live'
          : status;
  const glyphNeedsVolume = Boolean(activeGlyphDefinition && [
    'hexa', 'orbit', 'particle', 'liquidity', 'spectrum', 'fusion',
  ].includes(activeGlyphDefinition.id));
  const glyphVolumeAvailable = !glyphNeedsVolume || visibleCandles.some((candle) => Number(candle.volume) > 0);

  const settingsModal = settingsOpen ? (
    <Modal title="Chart settings" onClose={() => setSettingsOpen(false)}>
      <div className="space-y-2.5">
        <SettingRow label="Grid lines" hint="Show vertical and horizontal price grid." checked={settings.showGrid} onChange={(value) => setSettings((current) => ({ ...current, showGrid: value }))} />
        <SettingRow label="Volume" hint="Show the volume histogram under price." checked={settings.showVolume} onChange={(value) => setSettings((current) => ({ ...current, showVolume: value }))} />
        <SettingRow label="Watermark" hint="Show the TradingBible watermark behind the chart." checked={settings.showWatermark} onChange={(value) => setSettings((current) => ({ ...current, showWatermark: value }))} />
        <SettingRow label="Last price line" hint="Show the dashed last-price marker and axis label." checked={settings.showLastPrice} onChange={(value) => setSettings((current) => ({ ...current, showLastPrice: value }))} />
        <label className="block text-xs text-[#8e8e93]">
          Price scale
          <select value={settings.scale} onChange={(event) => setSettings((current) => ({ ...current, scale: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 text-xs text-[#f5f5f7] outline-none">
            <option value="normal">Normal</option>
            <option value="log">Logarithmic</option>
            <option value="percent">Percentage</option>
          </select>
        </label>
        <label className="block text-xs text-[#8e8e93]">
          Crosshair
          <select value={settings.crosshair} onChange={(event) => setSettings((current) => ({ ...current, crosshair: event.target.value }))} className="mt-1 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 text-xs text-[#f5f5f7] outline-none">
            <option value="magnet">Magnet</option>
            <option value="normal">Normal</option>
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            ['upColor', 'Up'],
            ['downColor', 'Down'],
            ['lineColor', 'Line'],
          ].map(([key, label]) => (
            <label key={key} className="text-[10px] uppercase tracking-wide text-[#636366]">
              {label}
              <input type="color" value={settings[key]} onChange={(event) => setSettings((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 h-8 w-full cursor-pointer rounded border border-white/10 bg-transparent" />
            </label>
          ))}
        </div>
        {activeGlyphDefinition ? (
          <div className="border-t border-white/5 pt-3">
            <GlyphSettings
              definition={activeGlyphDefinition}
              settings={activeGlyphSettings}
              onChange={updateActiveGlyphSettings}
              onReset={resetActiveGlyphSettings}
              onBrowse={() => { setSettingsOpen(false); setGlyphPickerOpen(true); }}
            />
          </div>
        ) : null}
        <button type="button" onClick={() => setSettings(DEFAULT_SETTINGS)} className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#c7c7cc] hover:text-[#f5f5f7]">
          <RotateCcw className="h-3.5 w-3.5" /> Reset to defaults
        </button>
      </div>
    </Modal>
  ) : null;

  const objectsModal = objectsOpen ? (
    <Modal title="Chart objects" onClose={() => setObjectsOpen(false)}>
      {dz.drawings.length === 0 ? (
        <p className="py-4 text-center text-xs text-[#8e8e93]">No drawings on {activeSymbol} yet.</p>
      ) : (
        <div className="space-y-1.5">
          {dz.drawings.map((drawing) => (
            <div key={drawing.id} className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5">
              <button type="button" onClick={() => { setSelected(drawing.id); setObjectsOpen(false); }} className="min-w-0 flex-1 text-left">
                <span className="font-mono text-[11px] text-[#f5f5f7]">{drawing.type}</span>
                <span className="ml-2 text-[10px] text-[#8e8e93]">
                  {drawing.text || (drawing.points?.[0]?.price != null ? fmtPrice(drawing.points[0].price) : '')}
                </span>
              </button>
              <button type="button" onClick={() => dz.update((previous) => previous.filter((item) => item.id !== drawing.id))} aria-label={`Delete ${drawing.type}`} className="rounded p-1 text-red-400/70 hover:bg-red-400/10 hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={clearAll} disabled={!dz.drawings.length} className="rounded-lg border border-red-400/20 px-3 py-1.5 text-xs text-red-400 disabled:opacity-40">Clear all</button>
        <button type="button" onClick={() => setObjectsOpen(false)} className="rounded-lg border border-[#d4af37]/25 px-3 py-1.5 text-xs font-semibold text-[#d4af37]">Done</button>
      </div>
    </Modal>
  ) : null;

  const templatesModal = templatesOpen ? (
    <Modal title="Drawing templates" onClose={() => setTemplatesOpen(false)}>
      <button type="button" onClick={saveTemplate} className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d4af37]/25 px-3 py-2 text-xs font-semibold text-[#d4af37]">
        <Save className="h-3.5 w-3.5" /> Save current drawings as template
      </button>
      <div className="mt-3 space-y-1.5">
        {dz.templates.length === 0 && <p className="py-3 text-center text-xs text-[#8e8e93]">No templates for {activeSymbol} yet.</p>}
        {dz.templates.map((template) => (
          <div key={template.id} className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5">
            <button type="button" onClick={() => { dz.applyTemplate(template); setTemplatesOpen(false); }} className="min-w-0 flex-1 text-left text-xs text-[#f5f5f7]">
              {template.name} {template.shared ? <span className="text-[9px] text-emerald-400">shared</span> : null}
            </button>
            <button type="button" onClick={() => dz.deleteTemplate(template.id)} aria-label={`Delete ${template.name}`} className="rounded p-1 text-[#636366] hover:text-red-400">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Modal>
  ) : null;

  const textModal = textPrompt ? (
    <Modal title="Text label" onClose={() => { setTextPrompt(null); setTool('cursor'); }}>
      <input
        autoFocus
        value={textPrompt.value}
        onChange={(event) => setTextPrompt((current) => ({ ...current, value: event.target.value }))}
        onKeyDown={(event) => { if (event.key === 'Enter') submitText(); }}
        placeholder="Label text"
        className="w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-3 py-2 text-sm text-[#f5f5f7] outline-none"
      />
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => { setTextPrompt(null); setTool('cursor'); }} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#8e8e93]">Cancel</button>
        <button type="button" onClick={submitText} className="rounded-lg bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-3 py-1.5 text-xs font-bold text-[#0a0a0f]">Add label</button>
      </div>
    </Modal>
  ) : null;

  const actionButton = 'flex min-h-[42px] items-center justify-start gap-2 rounded-lg border border-[#d4af37]/15 px-3 text-left text-[11px] font-semibold text-[#c7c7cc] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7]';
  const actionsModal = actionsOpen ? (
    <Modal title="Chart actions" onClose={() => setActionsOpen(false)}>
      <div className="space-y-4">
        {!isTv && (
          <div>
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Compare</p>
            <SymbolSearchPicker
              value={compareSymbol || 'Add compare…'}
              onChange={(next) => setCompareSymbol(next)}
              buttonClassName="w-full justify-between"
              dropdownClassName={fullscreen ? '!z-[140]' : ''}
            />
            {compareSymbol && (
              <button type="button" onClick={() => setCompareSymbol('')} className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-red-400 hover:underline">
                <X className="h-3 w-3" /> Clear compare
              </button>
            )}
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#636366]">Compare is normalized to the first loaded close so both lines share one scale.</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          {!isTv && (
            <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); setSettingsOpen(true); }}>
              <Settings2 className="h-3.5 w-3.5 text-[#d4af37]" /> Settings
            </button>
          )}
          {!isTv && (
            <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); setGlyphPickerOpen(true); }}>
              <Gem className="h-3.5 w-3.5 text-[#d4af37]" /> Glyph studio
            </button>
          )}
          <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); toggleReplay(); }}>
            <History className="h-3.5 w-3.5 text-[#d4af37]" /> {replayActive ? 'Exit replay' : 'Replay chart'}
          </button>
          {!publicMode && (
            <Link to={`/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`} target="_blank" rel="noreferrer" onClick={() => setActionsOpen(false)} className={actionButton}>
              <Bell className="h-3.5 w-3.5 text-[#d4af37]" /> Price alert
            </Link>
          )}
          <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); handleSnapshot(); }}>
            <Camera className="h-3.5 w-3.5 text-[#d4af37]" /> Snapshot
          </button>
          {!isTv && (
            <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); exportPng(); }}>
              <Download className="h-3.5 w-3.5 text-[#d4af37]" /> Export PNG
            </button>
          )}
          <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); handleShare(); }}>
            <Share2 className="h-3.5 w-3.5 text-[#d4af37]" /> Share view
          </button>
        </div>
        {onLayoutChange && (
          <div>
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Chart layout</p>
            <div className="flex items-center gap-1 rounded-lg border border-[#d4af37]/15 p-1" role="group" aria-label="Chart layout">
              {LAYOUTS.map((item) => (
                <button key={item.id} type="button" onClick={() => { onLayoutChange(item.id); setActionsOpen(false); }} className={`flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-md text-[10px] font-semibold ${layout === item.id ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
                  <item.icon className="h-3.5 w-3.5" /> {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!isTv && (
          <div className="border-t border-white/5 pt-3">
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Drawings · {dz.drawings.length}</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); setObjectsOpen(true); }}>
                <List className="h-3.5 w-3.5 text-[#d4af37]" /> Objects
              </button>
              <button type="button" className={actionButton} onClick={() => { setActionsOpen(false); setTemplatesOpen(true); }}>
                <BookMarked className="h-3.5 w-3.5 text-[#d4af37]" /> Templates
              </button>
              <button type="button" disabled={!dz.drawings.length || locked} onClick={() => { setActionsOpen(false); clearAll(); }} className={`${actionButton} text-red-400 disabled:opacity-40`}>
                <Eraser className="h-3.5 w-3.5" /> Clear all
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  ) : null;

  // ── Left workbench rail ────────────────────────────────────────────────
  // The terminal is chart-first: controls live in a narrow left rail and
  // open flyouts, not in a stack of horizontal bars above the canvas.
  const useLeftRail = !isTv && !compact && (showToolbar || showDrawingToolbar);
  const currentTool = DRAW_TOOLS.find((item) => item.id === tool) || DRAW_TOOLS[0];
  const styleTarget = selectedDrawing
    ? { ...DEFAULT_TOOL_STYLE, ...selectedDrawing }
    : activeToolStyle;
  const styleTargetLabel = selectedDrawing
    ? `Selected ${DRAW_TOOLS.find((item) => item.id === selectedDrawing.type)?.label || 'drawing'}`
    : `New ${currentTool.label}`;
  const railPanelTitles = {
    market: 'Market & chart',
    style: 'Drawing style',
    objects: 'Chart objects',
  };

  const railIconClass = (active) => `grid h-8 w-8 shrink-0 place-items-center rounded-md border transition ${active
    ? 'border-[#d4af37]/55 bg-[#d4af37]/15 text-[#d4af37]'
    : 'border-transparent text-[#8e8e93] hover:border-[#d4af37]/20 hover:bg-white/[0.04] hover:text-[#f5f5f7]'}`;

  const railPanelNode = railPanel && useLeftRail ? (
    <div className="absolute left-0 top-0 z-40 flex max-h-full w-[min(18.5rem,calc(100vw-6rem))] flex-col overflow-hidden border-b border-r border-[#d4af37]/20 bg-[#0b0b10]/[0.98] shadow-[18px_24px_60px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/8 px-3 py-2.5">
        <div>
          <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#d4af37]">{railPanelTitles[railPanel]}</div>
          <div className="mt-0.5 text-[10px] text-[#8e8e93]">{activeSymbol} · {activeTimeframe}</div>
        </div>
        <button type="button" onClick={() => setRailPanel(null)} aria-label="Close chart panel" className="grid h-7 w-7 place-items-center rounded-md border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {railPanel === 'market' && (
          <div className="space-y-3">
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
              Symbol
              <div className="mt-1"><SymbolSearchPicker value={activeSymbol} onChange={changeSymbol} buttonClassName="w-full justify-between !py-2" dropdownClassName={fullscreen ? '!z-[160]' : ''} /></div>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                Timeframe
                <select value={activeTimeframe} onChange={(event) => changeTimeframe(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 font-mono text-[11px] text-[#f5f5f7] outline-none">
                  {TIMEFRAME_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((option) => <option key={option} value={option}>{option}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                Chart
                <select value={effectiveType} onChange={(event) => changeChartType(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 text-[11px] text-[#f5f5f7] outline-none">
                  <ChartTypeOptions types={availableChartTypes} />
                </select>
              </label>
            </div>
            <button type="button" onClick={() => setGlyphPickerOpen(true)} className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-[#d4af37]/15 px-3 text-xs font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
              <span className="flex items-center gap-2"><Gem className="h-3.5 w-3.5 text-[#d4af37]" /> Glyph studio</span>
              <span className="rounded bg-[#d4af37]/12 px-1.5 py-0.5 font-mono text-[9px] text-[#d4af37]">{activeGlyphDefinition ? activeGlyphDefinition.shortName : '12 objects'}</span>
            </button>
            <button type="button" onClick={() => setPickerOpen(true)} className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-[#d4af37]/15 px-3 text-xs font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
              <span className="flex items-center gap-2"><Layers className="h-3.5 w-3.5 text-[#d4af37]" /> Indicators</span>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px]">{indicators.length}</span>
            </button>
            <button type="button" onClick={() => setSettingsOpen(true)} className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-[#d4af37]/15 px-3 text-xs font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
              <Settings2 className="h-3.5 w-3.5 text-[#d4af37]" /> Chart settings
            </button>
            <button type="button" onClick={() => setActionsOpen(true)} className="flex min-h-[38px] w-full items-center gap-2 rounded-lg border border-[#d4af37]/15 px-3 text-xs font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
              <Ellipsis className="h-3.5 w-3.5 text-[#d4af37]" /> Compare & actions
            </button>
            {onLayoutChange && (
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">Layout</div>
                <div className="flex gap-1 rounded-lg border border-[#d4af37]/15 p-1">
                  {LAYOUTS.map((item) => (
                    <button key={item.id} type="button" onClick={() => onLayoutChange(item.id)} title={item.label} className={`flex min-h-[32px] flex-1 items-center justify-center rounded-md ${layout === item.id ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
                      <item.icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {railPanel === 'style' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-[#d4af37]/20 bg-[#d4af37]/[0.05] px-2.5 py-2">
              <div className="text-[11px] font-bold text-[#f5f5f7]">{styleTargetLabel}</div>
              <div className="mt-0.5 text-[10px] leading-relaxed text-[#8e8e93]">
                {selectedDrawing ? 'Changes apply to the selected object on the chart.' : 'Changes apply to the next object you draw.'}
              </div>
            </div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
              Colour
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-1.5">
                <input type="color" value={styleTarget.color || '#d4af37'} onChange={(event) => updateDrawingStyle({ color: event.target.value })} className="h-7 w-10 cursor-pointer rounded border border-white/10 bg-transparent" />
                <input value={styleTarget.color || '#d4af37'} onChange={(event) => updateDrawingStyle({ color: event.target.value })} aria-label="Drawing colour hex value" className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-[#f5f5f7] outline-none" />
              </div>
            </label>
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">Line width</div>
              <div className="flex items-center gap-1 rounded-lg border border-[#d4af37]/15 p-1">
                {[1, 1.5, 2, 3].map((width) => (
                  <button key={width} type="button" onClick={() => updateDrawingStyle({ lineWidth: width })} className={`min-h-[30px] flex-1 rounded-md font-mono text-[10px] ${Number(styleTarget.lineWidth) === width ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>{width}</button>
                ))}
              </div>
            </div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
              Line style
              <select value={styleTarget.lineStyle || 'solid'} onChange={(event) => updateDrawingStyle({ lineStyle: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 text-[11px] text-[#f5f5f7] outline-none">
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </label>
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
              Fill opacity <span className="ml-1 font-mono text-[10px] text-[#d4af37]">{Math.round((Number(styleTarget.fillOpacity) || 0) * 100)}%</span>
              <input type="range" min="0" max="0.4" step="0.01" value={Number(styleTarget.fillOpacity) || 0} onChange={(event) => updateDrawingStyle({ fillOpacity: Number(event.target.value) })} className="mt-1 w-full accent-[#d4af37]" />
            </label>
            {(selectedDrawing?.type === 'text' || (!selectedDrawing && tool === 'text')) && (
              <>
                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                  Font size <span className="ml-1 font-mono text-[10px] text-[#d4af37]">{Number(styleTarget.fontSize) || 12}px</span>
                  <input type="range" min="9" max="28" step="1" value={Number(styleTarget.fontSize) || 12} onChange={(event) => updateDrawingStyle({ fontSize: Number(event.target.value) })} className="mt-1 w-full accent-[#d4af37]" />
                </label>
                {selectedDrawing?.type === 'text' && (
                  <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e8e93]">
                    Text
                    <input value={selectedDrawing.text || ''} onChange={(event) => updateDrawingStyle({ text: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-2 text-[11px] text-[#f5f5f7] outline-none" />
                  </label>
                )}
              </>
            )}
            {selectedDrawing && (
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={duplicateSelected} className="flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/15 text-[10px] font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40"><Copy className="h-3.5 w-3.5" /> Duplicate</button>
                <button type="button" onClick={() => moveSelectedLayer('front')} className="flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/15 text-[10px] font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40"><ArrowUpRight className="h-3.5 w-3.5" /> Front</button>
                <button type="button" onClick={useSelectedAsDefault} className="col-span-2 flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/[0.06] text-[10px] font-semibold text-[#d4af37] hover:border-[#d4af37]/50"><Check className="h-3.5 w-3.5" /> Use style for new {selectedDrawing.type}</button>
              </div>
            )}
            <button type="button" onClick={resetDrawingStyle} className="flex min-h-[34px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-[10px] font-semibold text-[#8e8e93] hover:text-[#f5f5f7]">
              <RotateCcw className="h-3.5 w-3.5" /> Reset {selectedDrawing ? 'object' : 'tool'} style
            </button>
            <p className="text-[10px] leading-relaxed text-[#636366]">Tip: select an object with the cursor, then use this panel to change colour, line weight, dash, fill, text and font size.</p>
          </div>
        )}

        {railPanel === 'objects' && (
          <div className="space-y-2">
            {dz.drawings.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#8e8e93]">No drawings on {activeSymbol} yet.</p>
            ) : dz.drawings.slice().reverse().map((drawing) => (
              <div key={drawing.id} className={`flex items-center gap-1.5 rounded-lg border px-1.5 py-1 ${selected === drawing.id ? 'border-[#d4af37]/40 bg-[#d4af37]/[0.06]' : 'border-white/5 bg-white/[0.02]'}`}>
                <button type="button" onClick={() => { setSelected(drawing.id); setTool('cursor'); }} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-mono text-[10px] text-[#f5f5f7]">{drawing.type}</span>
                  <span className="block truncate text-[9px] text-[#8e8e93]">{drawing.text || (drawing.points?.[0]?.price != null ? fmtPrice(drawing.points[0].price) : '')}</span>
                </button>
                <button type="button" onClick={() => dz.update((previous) => previous.filter((item) => item.id !== drawing.id))} aria-label={`Delete ${drawing.type}`} className="grid h-7 w-7 place-items-center rounded text-red-400/70 hover:bg-red-400/10 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-1.5 border-t border-white/5 pt-2">
              <button type="button" onClick={() => setObjectsOpen(true)} className="min-h-[34px] rounded-lg border border-[#d4af37]/15 text-[10px] font-semibold text-[#c7c7cc]">All objects</button>
              <button type="button" onClick={clearAll} disabled={!dz.drawings.length} className="min-h-[34px] rounded-lg border border-red-400/20 text-[10px] font-semibold text-red-400 disabled:opacity-40">Clear all</button>
            </div>
          </div>
        )}
      </div>
    </div>
  ) : null;

  // The fullscreen split/quad deck has one shared tool rail. Drawing tools
  // apply to every pane; object actions follow the pane the trader last used.
  const paneAwareAction = useCallback((name, fallback) => {
    if (splitStageActive) {
      const api = paneApisRef.current[activePaneIndexRef.current];
      if (typeof api?.[name] === 'function') {
        api[name]();
        return;
      }
    }
    fallback?.();
  }, [splitStageActive]);
  const openIndicators = useCallback(() => paneAwareAction('openIndicators', () => setPickerOpen(true)), [paneAwareAction]);
  const openSettings = useCallback(() => paneAwareAction('openSettings', () => setSettingsOpen(true)), [paneAwareAction]);
  const openActions = useCallback(() => paneAwareAction('openActions', () => setActionsOpen(true)), [paneAwareAction]);
  const railUndo = useCallback(() => paneAwareAction('undo', undo), [paneAwareAction, undo]);
  const railRedo = useCallback(() => paneAwareAction('redo', redo), [paneAwareAction, redo]);
  const railRemoveSelected = useCallback(() => paneAwareAction('removeSelected', removeSelected), [paneAwareAction, removeSelected]);
  const railCanUndo = splitStageActive ? Boolean(activePaneApiState?.canUndo) : dz.canUndo;
  const railCanRedo = splitStageActive ? Boolean(activePaneApiState?.canRedo) : dz.canRedo;
  const railHasSelection = splitStageActive ? Boolean(activePaneApiState?.hasSelection) : Boolean(selected);
  const railIndicatorCount = splitStageActive ? Number(activePaneApiState?.indicatorCount || 0) : indicators.length;
  const railDrawingsCount = splitStageActive ? Number(activePaneApiState?.drawingsCount || 0) : dz.drawings.length;

  const chartRail = useLeftRail ? (
    <aside className={`tb-chart-rail flex w-11 shrink-0 flex-col border-r border-white/8 bg-[#0a0a0f] sm:w-12 ${fullscreen ? 'tb-focus-tools' : ''}`} aria-label="Chart tools">
      {brandHref && !fullscreen && (
        <Link to={brandHref} aria-label="TradingBible public terminal" title="TradingBible public terminal" className="mx-auto mt-1.5 grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/10 transition hover:border-[#d4af37]/60 hover:bg-[#d4af37]/15">
          <img src={TRADINGBIBLE_LOGO} alt="TradingBible" className="h-5 w-5 rounded object-contain" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
        </Link>
      )}
      {!fullscreen && (
        <button type="button" onClick={toggleFullscreen} title="Fullscreen" aria-label="Fullscreen" className="mx-auto mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#d4af37]/15 text-[#8e8e93] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7]">
          <Maximize2 className="h-4 w-4" />
        </button>
      )}
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto px-1 py-1.5">
        {showToolbar && (
          <>
            <button type="button" onClick={() => setRailPanel((value) => (value === 'market' ? null : 'market'))} title={`${activeSymbol} market controls`} aria-label="Market and chart controls" className={railIconClass(railPanel === 'market')}>
              <CandlestickChart className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setRailPanel((value) => (value === 'market' ? null : 'market'))} title={`Timeframe ${activeTimeframe}`} aria-label={`Timeframe ${activeTimeframe}`} className="grid h-7 w-10 shrink-0 place-items-center rounded-md border border-[#d4af37]/15 font-mono text-[9px] font-bold text-[#d4af37] hover:border-[#d4af37]/40">
              {activeTimeframe}
            </button>
            {!fullscreen && (
              <button type="button" onClick={toggleReplay} title={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'} aria-label={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'} aria-pressed={replayActive} className={railIconClass(replayActive)}>
                <History className="h-4 w-4" />
              </button>
            )}
          </>
        )}
        {showDrawingToolbar && (
          <>
            <div className="my-1 h-px w-7 shrink-0 bg-white/8" />
            {DRAW_TOOLS.map((item) => (
              <button key={item.id} type="button" onClick={() => { cancelInteraction(); setTool(item.id); setPending([]); }} title={item.label} aria-label={item.label} aria-pressed={tool === item.id} disabled={locked && item.id !== 'cursor'} className={railIconClass(tool === item.id)}>
                <item.icon className="h-4 w-4" />
              </button>
            ))}
            <div className="my-1 h-px w-7 shrink-0 bg-white/8" />
            <button type="button" onClick={() => setMagnet((value) => !value)} title="Magnet: snap to OHLC" aria-label="Magnet: snap to OHLC" aria-pressed={magnet} className={railIconClass(magnet)}><Magnet className="h-4 w-4" /></button>
            <button type="button" onClick={() => setLocked((value) => !value)} title={locked ? 'Unlock drawings' : 'Lock drawings'} aria-label={locked ? 'Unlock drawings' : 'Lock drawings'} aria-pressed={locked} className={railIconClass(locked)}>{locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}</button>
            <button type="button" onClick={() => setHideDrawings((value) => !value)} title={hideDrawings ? 'Show drawings' : 'Hide drawings'} aria-label={hideDrawings ? 'Show drawings' : 'Hide drawings'} aria-pressed={hideDrawings} className={railIconClass(hideDrawings)}>{hideDrawings ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            <button type="button" onClick={railUndo} disabled={!railCanUndo || locked} title="Undo" aria-label="Undo drawing" className={`${railIconClass(false)} disabled:opacity-35`}><RotateCcw className="h-4 w-4" /></button>
            <button type="button" onClick={railRedo} disabled={!railCanRedo || locked} title="Redo" aria-label="Redo drawing" className={`${railIconClass(false)} disabled:opacity-35`}><Redo2 className="h-4 w-4" /></button>
            <button type="button" onClick={railRemoveSelected} disabled={!railHasSelection || locked} title="Delete selected drawing" aria-label="Delete selected drawing" className={`${railIconClass(false)} text-red-400/80 hover:text-red-400 disabled:opacity-35`}><Trash2 className="h-4 w-4" /></button>
            {tool === 'path' && pending.length >= 2 && (
              <button type="button" onClick={finishPath} title="Finish path" aria-label="Finish path" className={railIconClass(true)}><Check className="h-4 w-4" /></button>
            )}
            <div className="my-1 h-px w-7 shrink-0 bg-white/8" />
            <button type="button" onClick={() => setRailPanel((value) => (value === 'style' ? null : 'style'))} title="Drawing style settings" aria-label="Drawing style settings" aria-pressed={railPanel === 'style'} className={`${railIconClass(railPanel === 'style')} relative`}>
              <Palette className="h-4 w-4" />
              {selectedDrawing && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />}
            </button>
            <button type="button" onClick={() => setRailPanel((value) => (value === 'objects' ? null : 'objects'))} title="Chart objects" aria-label="Chart objects" aria-pressed={railPanel === 'objects'} className={railIconClass(railPanel === 'objects')}><List className="h-4 w-4" /></button>
            <button type="button" onClick={() => setTemplatesOpen(true)} title="Drawing templates" aria-label="Drawing templates" className={railIconClass(false)}><BookMarked className="h-4 w-4" /></button>
          </>
        )}
        {showToolbar && (
          <>
            <div className="my-1 h-px w-7 shrink-0 bg-white/8" />
            <button type="button" onClick={openIndicators} title={`Indicators (${railIndicatorCount})`} aria-label="Configure indicators" className={railIconClass(false)}>
              <Layers className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setGlyphPickerOpen(true)} title="TradingBible Glyph studio" aria-label="Open TradingBible Glyph studio" className={railIconClass(Boolean(activeGlyphDefinition))}><Gem className="h-4 w-4" /></button>
            <button type="button" onClick={openSettings} title="Chart settings" aria-label="Chart settings" className={railIconClass(false)}><Settings2 className="h-4 w-4" /></button>
            <button type="button" onClick={openActions} title="More chart actions" aria-label="More chart actions" className={`${railIconClass(false)} relative`}>
              <Ellipsis className="h-4 w-4" />
              {(compareSymbol || railDrawingsCount > 0) && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />}
            </button>
          </>
        )}
        <div className="my-1 h-px w-7 shrink-0 bg-white/8" />
        <button type="button" onClick={handleSnapshot} title="Snapshot / download PNG" aria-label="Snapshot or download PNG" className={railIconClass(false)}><Camera className="h-4 w-4" /></button>
        <button type="button" onClick={handleShare} title="Share this chart view" aria-label="Share this chart view" className={railIconClass(false)}><Share2 className="h-4 w-4" /></button>
        <button type="button" onClick={resetView} title="Fit chart to screen" aria-label="Fit chart to screen" className={railIconClass(false)}><Crosshair className="h-4 w-4" /></button>
        {!publicMode && (
          <Link to={`/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`} target="_blank" rel="noreferrer" title="Price alert (opens in a new tab)" aria-label="Price alert (opens in a new tab)" className={railIconClass(false)}><Bell className="h-4 w-4" /></Link>
        )}
      </div>
    </aside>
  ) : null;

  const toolbar = showToolbar && !useLeftRail && !fullscreen ? (
    <div className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto border-b border-white/8 bg-[#0c0c11]/95 px-2 py-1.5">
      {brandHref && (
        <Link
          to={brandHref}
          aria-label="TradingBible public terminal"
          title="TradingBible public terminal"
          className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/10 transition hover:border-[#d4af37]/60 hover:bg-[#d4af37]/15"
        >
          <img
            src={TRADINGBIBLE_LOGO}
            alt="TradingBible"
            className="h-5 w-5 rounded object-contain"
            onError={(event) => { event.currentTarget.style.display = 'none'; }}
          />
        </Link>
      )}
      {compact && fullscreen && (
        <span className="shrink-0 font-mono text-[11px] font-bold text-[#f5f5f7]" title={symbolName(activeSymbol)}>
          {activeSymbol}
        </span>
      )}
      {!compact && (
        <div className="hidden min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex">
          {!hidePicker ? (
            <div className="min-w-0 shrink-0">
              <SymbolSearchPicker
                value={activeSymbol}
                onChange={changeSymbol}
                buttonClassName="!py-1 !text-[11px]"
                dropdownClassName={fullscreen ? '!z-[140]' : ''}
              />
            </div>
          ) : (
            <span className="font-mono text-xs font-bold text-[#f5f5f7]">{activeSymbol}</span>
          )}
          <span className="max-w-[8rem] shrink-0 truncate text-[10px] text-[#8e8e93]">{symbolName(activeSymbol)}</span>
          <span className="shrink-0 font-mono text-sm font-bold text-[#f5f5f7]">{fmtPrice(displayPrice)}</span>
          <span className={`shrink-0 font-mono text-[11px] font-semibold ${up ? 'text-emerald-400' : 'text-red-400'}`}>
            {displayChange == null ? '—' : `${up ? '+' : ''}${Number(displayChange).toFixed(2)}%`}
          </span>
          {showNoFeed && <span className="shrink-0 rounded bg-red-400/15 px-1 py-0.5 text-[9px] font-bold text-red-400">NO FEED</span>}
          {showClosed && <span className="shrink-0 rounded bg-[#d4af37]/15 px-1 py-0.5 text-[9px] font-bold text-[#d4af37]">CLOSED</span>}
          {showDelayed && <span className="shrink-0 rounded bg-amber-400/15 px-1 py-0.5 text-[9px] font-bold text-amber-400">DELAYED</span>}
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center justify-end gap-1">
        {!paneMode && <select
          value={activeTimeframe}
          onChange={(event) => changeTimeframe(event.target.value)}
          aria-label="Chart timeframe"
          className="h-7 w-16 shrink-0 rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-1.5 font-mono text-[11px] text-[#f5f5f7] outline-none sm:w-auto"
        >
          {TIMEFRAME_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((option) => <option key={option} value={option}>{option}</option>)}
            </optgroup>
          ))}
        </select>}
        {!paneMode && <select
          value={effectiveType}
          onChange={(event) => changeChartType(event.target.value)}
          aria-label="Chart type"
          className="h-7 w-[7.75rem] shrink-0 rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] pl-1.5 pr-5 text-[10px] text-[#f5f5f7] outline-none sm:w-auto sm:px-1.5 sm:text-[11px]"
        >
          <ChartTypeOptions types={availableChartTypes} />
        </select>}
        {!paneMode && (
          <button
            type="button"
            onClick={() => setGlyphPickerOpen(true)}
            className="flex h-7 w-7 shrink-0 items-center justify-center gap-1 rounded-lg border border-[#d4af37]/15 text-[11px] text-[#d4af37] hover:border-[#d4af37]/40 sm:w-auto sm:px-2"
            title="Open TradingBible Glyph studio"
            aria-label="Open TradingBible Glyph studio"
          >
            <Gem className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Glyphs</span>
          </button>
        )}
        {!isTv && (
          <button type="button" onClick={() => setPickerOpen(true)} className="flex h-7 w-7 shrink-0 items-center justify-center gap-1 rounded-lg border border-[#d4af37]/15 text-[11px] text-[#d4af37] hover:border-[#d4af37]/40 sm:w-auto sm:px-2" title="Configure indicators">
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Indicators</span>
            <span className="hidden sm:inline">({indicators.length})</span>
          </button>
        )}
        <button type="button" onClick={toggleReplay} className={`flex h-7 w-7 shrink-0 items-center justify-center gap-1 rounded-lg border text-[11px] ${replayActive ? 'border-[#0a84ff]/45 bg-[#0a84ff]/10 text-[#0a84ff]' : 'border-[#d4af37]/15 text-[#d4af37] hover:border-[#d4af37]/40'}`} title={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'} aria-label={replayActive ? 'Exit chart replay' : 'Replay candles on this chart'} aria-pressed={replayActive}>
          <History className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">{replayActive ? 'Exit replay' : 'Replay'}</span>
        </button>
        {!compact && (
          <>
            <button type="button" onClick={handleSnapshot} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#d4af37]/30 text-[#d4af37] hover:bg-[#d4af37]/10" title="Snapshot to journal and download PNG">
              <Camera className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setActionsOpen(true)} className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#d4af37]/15 hover:text-[#f5f5f7] ${compareSymbol ? 'text-[#60a5fa]' : 'text-[#8e8e93]'}`} title="More chart actions" aria-label="More chart actions">
              <Ellipsis className="h-3.5 w-3.5" />
              {(compareSymbol || dz.drawings.length > 0) && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />}
            </button>
          </>
        )}
        {!fullscreen && allowFullscreen && (
          <button type="button" onClick={toggleFullscreen} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]" title="Fullscreen" aria-label="Fullscreen">
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  ) : null;

  const drawingToolbar = !isTv && showDrawingToolbar && !useLeftRail ? (
    <div role="toolbar" aria-label="Drawing tools" className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-white/5 bg-[#0c0c11]/80 px-2 py-1">
      {(compact ? DRAW_TOOLS.filter((item) => COMPACT_TOOL_IDS.includes(item.id)) : DRAW_TOOLS).map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => { cancelInteraction(); setTool(item.id); setPending([]); }}
          title={item.label}
          aria-label={item.label}
          aria-pressed={tool === item.id}
          disabled={locked}
          className={`shrink-0 rounded-lg border p-1.5 transition ${tool === item.id ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'} disabled:opacity-40`}
        >
          <item.icon className="h-3.5 w-3.5" />
        </button>
      ))}
      <div className="mx-1 h-4 w-px shrink-0 bg-[#d4af37]/15" />
      <button type="button" onClick={() => setMagnet((value) => !value)} title="Magnet: snap to OHLC" aria-label="Magnet: snap to OHLC" aria-pressed={magnet} className={`shrink-0 rounded-lg border p-1.5 ${magnet ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
        <Magnet className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={() => setLocked((value) => !value)} title={locked ? 'Unlock drawings' : 'Lock drawings'} aria-label={locked ? 'Unlock drawings' : 'Lock drawings'} aria-pressed={locked} className={`shrink-0 rounded-lg border p-1.5 ${locked ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
        {locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
      </button>
      <button type="button" onClick={() => setHideDrawings((value) => !value)} title={hideDrawings ? 'Show drawings' : 'Hide drawings'} aria-label={hideDrawings ? 'Show drawings' : 'Hide drawings'} aria-pressed={hideDrawings} className={`shrink-0 rounded-lg border p-1.5 ${hideDrawings ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]' : 'border-[#d4af37]/15 text-[#8e8e93] hover:text-[#f5f5f7]'}`}>
        {hideDrawings ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </button>
      <button type="button" onClick={undo} disabled={!dz.canUndo || locked} title="Undo" aria-label="Undo drawing" className="shrink-0 rounded-lg border border-[#d4af37]/15 p-1.5 text-[#8e8e93] hover:text-[#f5f5f7] disabled:opacity-40">
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={redo} disabled={!dz.canRedo || locked} title="Redo" aria-label="Redo drawing" className="shrink-0 rounded-lg border border-[#d4af37]/15 p-1.5 text-[#8e8e93] hover:text-[#f5f5f7] disabled:opacity-40">
        <Redo2 className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={removeSelected} disabled={!selected || locked} title="Delete selected drawing" aria-label="Delete selected drawing" className="shrink-0 rounded-lg border border-[#d4af37]/15 p-1.5 text-red-400/70 hover:text-red-400 disabled:opacity-40">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
      {tool === 'path' && pending.length >= 2 ? (
        <button type="button" onClick={finishPath} title="Finish path" className="shrink-0 rounded-lg border border-[#d4af37]/50 bg-[#d4af37]/15 p-1.5 text-[#d4af37]">
          <Check className="h-3.5 w-3.5" />
        </button>
      ) : null}
      <button type="button" onClick={() => setActionsOpen(true)} title="More drawing actions" aria-label="More drawing actions" className="shrink-0 rounded-lg border border-[#d4af37]/15 p-1.5 text-[#8e8e93] hover:text-[#f5f5f7]">
        <Ellipsis className="h-3.5 w-3.5" />
      </button>
      {dz.saveError ? (
        <span className="ml-1 shrink-0 text-[10px] text-amber-400">{dz.saveError}</span>
      ) : dz.drawings.length > 0 ? (
        <span className="ml-1 shrink-0 text-[10px] text-emerald-400">✓ {dz.drawings.length}</span>
      ) : null}
    </div>
  ) : null;

  const legend = !isTv && showLegend ? (
    <div className="tb-chart-legend">
      <div className="tb-chart-legend__id">
        <b>{activeSymbol}</b>
        <span>{activeTimeframe}</span>
      </div>
      <div className="tb-chart-legend__ohlc">
        {hovered?.open != null ? (
          <>
            <span>O <b>{fmtPrice(hovered.open)}</b></span>
            <span className="is-up">H <b>{fmtPrice(hovered.high)}</b></span>
            <span className="is-down">L <b>{fmtPrice(hovered.low)}</b></span>
            <span>C <b>{fmtPrice(hovered.close)}</b></span>
          </>
        ) : hovered?.value != null ? (
          <span>C <b>{fmtPrice(hovered.value)}</b></span>
        ) : null}
      </div>
      {hovered?.volume != null && <span className="tb-chart-legend__vol">V {fmtCompact(hovered.volume)}</span>}
      {hovered?.time != null && <span className="tb-chart-legend__time">{timeLabel(hovered.time)}</span>}
      {activeGlyphDefinition && (
        <span
          className="tb-chart-legend__tag is-glyph"
          title={`${activeGlyphDefinition.description} ${activeGlyphDefinition.dataNote}`}
        >
          {activeGlyphDefinition.shortName} · {glyphDataBadge(activeGlyphDefinition)}
        </span>
      )}
      {glyphNeedsVolume && !glyphVolumeAvailable && (
        <span className="tb-chart-legend__tag is-unavailable" title="The candle feed returned no volume. The volume dimension is omitted; no synthetic volume is drawn.">
          VOLUME UNAVAILABLE
        </span>
      )}
      {showNoFeed && <span className="tb-chart-legend__tag">NO FEED</span>}
      {showClosed && <span className="tb-chart-legend__tag is-closed">CLOSED</span>}
      {showDelayed && <span className="tb-chart-legend__tag is-delayed">DELAYED</span>}
    </div>
  ) : null;

  const selectedLabel = selectedDrawing
    ? DRAW_TOOLS.find((item) => item.id === selectedDrawing.type)?.label || 'Drawing'
    : null;

  const chartBody = (
    <div className={`relative min-h-0 ${fullscreen ? 'tb-focus-chart' : ''} ${height === 'h-full' ? 'flex-1' : ''} ${isLight ? 'bg-[#ffffff]' : 'bg-[#000000]'}`}>
      {isTv ? (
        <div className={height === 'h-full' ? 'h-full w-full' : `${height || 'h-[460px]'} w-full`}>
          <TradingViewChart symbol={activeSymbol} timeframe={activeTimeframe} dark={!isLight} />
        </div>
      ) : (
        <>
          <div
            ref={wrapRef}
            data-tb-chart={activeSymbol}
            data-tb-chart-type={effectiveType}
            style={{ touchAction: 'none' }}
            className={height === 'h-full' ? 'h-full w-full' : `${height || 'h-[460px]'} w-full`}
          />
          {legend}
          {selectedDrawing && !locked && !hideDrawings && (
            <div className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-lg border border-[#d4af37]/30 bg-[#0a0a0f]/90 p-1 shadow-lg backdrop-blur">
              <span className="hidden max-w-[8rem] truncate px-1.5 text-[10px] font-semibold text-[#d4af37] sm:inline">
                {DRAW_TOOLS.find((item) => item.id === selectedDrawing.type)?.label || 'Drawing'}
              </span>
              <button type="button" onClick={() => setRailPanel('style')} title="Edit drawing style" aria-label="Edit drawing style" className="grid h-7 w-7 place-items-center rounded-md border border-[#d4af37]/20 text-[#d4af37] hover:bg-[#d4af37]/10">
                <Palette className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={duplicateSelected} title="Duplicate drawing" aria-label="Duplicate drawing" className="grid h-7 w-7 place-items-center rounded-md border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]">
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={removeSelected} title="Delete drawing" aria-label="Delete drawing" className="grid h-7 w-7 place-items-center rounded-md border border-white/10 text-red-400/80 hover:bg-red-400/10 hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {tool !== 'cursor' && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-2 sm:top-3">
              <div role="status" aria-live="polite" className="max-w-full truncate rounded-full border border-[#d4af37]/35 bg-[#0a0a0f]/90 px-3 py-1 font-mono text-[10px] font-semibold text-[#f5f5f7] shadow-lg backdrop-blur">
                <span className="text-[#d4af37]">{DRAW_TOOLS.find((item) => item.id === tool)?.label || 'Drawing'}</span>
                <span className="ml-2 text-[#aeaeb2]">
                  {tool === 'path'
                    ? `Click to add anchors · ${pending.length} placed · Enter/double-click to finish · Esc to cancel`
                    : `Click point ${Math.min(pending.length + 1, DRAW_TOOLS.find((item) => item.id === tool)?.clicks || 1)} of ${DRAW_TOOLS.find((item) => item.id === tool)?.clicks || 1} · Esc to cancel`}
                </span>
              </div>
            </div>
          )}
          {tool === 'cursor' && selectedDrawing && !locked && !hideDrawings && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center px-2 sm:top-3">
              <div role="status" aria-live="polite" className="max-w-full truncate rounded-full border border-[#d4af37]/30 bg-[#0a0a0f]/88 px-3 py-1 font-mono text-[10px] font-semibold text-[#f5f5f7] shadow-lg backdrop-blur">
                <span className="text-[#d4af37]">Selected {selectedLabel}</span>
                <span className="ml-2 text-[#aeaeb2]">
                  <span className="hidden sm:inline">Drag body to move · Drag handles to edit · Del to remove</span>
                  <span className="sm:hidden">Drag to move · Handles to edit</span>
                </span>
              </div>
            </div>
          )}
          {status === 'error' && !candles.length && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-[#0a0a0f]/60 text-center">
              <div>
                <p className="text-sm text-red-400">Could not load candles for {activeSymbol}.</p>
                <button type="button" onClick={refresh} className="mt-2 rounded-lg border border-[#d4af37]/30 px-3 py-1.5 text-xs font-semibold text-[#d4af37]">Retry</button>
              </div>
            </div>
          )}
          {status === 'loading' && !candles.length && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-[#0a0a0f]/40">
              <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
            </div>
          )}
          {status === 'ready' && !candles.length && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-[#0a0a0f]/40 px-4 text-center">
              <div>
                <p className="text-sm text-[#8e8e93]">No candles returned for {activeSymbol} {activeTimeframe}.</p>
                <p className="mt-1 text-xs text-[#636366]">The market may be closed or the provider has no history for this interval.</p>
                <button type="button" onClick={refresh} className="mt-2 rounded-lg border border-[#d4af37]/30 px-3 py-1.5 text-xs font-semibold text-[#d4af37]">Retry</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const footer = !compact && !isTv && !fullscreen ? (
    <div className="hidden flex-wrap items-center gap-x-3 gap-y-0.5 border-t border-white/5 bg-[#0c0c11]/80 px-2 py-1 font-mono text-[10px] text-[#636366] sm:flex">
      <span>{visibleCandles.length}{replayActive ? ` / ${candles.length}` : ''} bars</span>
      <span>{replayActive ? 'Replay' : sourceLabel(source)}</span>
      <span>{replayActive ? (replayPlaying ? 'playing' : 'paused') : status}</span>
      {compareSymbol && <span className="text-[#60a5fa]">vs {compareSymbol}</span>}
      <span className="ml-auto">{dz.drawings.length} objects · {locked ? 'locked' : 'editable'}</span>
    </div>
  ) : null;

  const tvNote = isTv ? (
    <div className="border-t border-white/5 bg-[#0c0c11]/80 px-2 py-1 text-[10px] text-[#8e8e93]">
      Third-party TradingView embed. Drawings and indicators live in TradingView, not in TradingBible. Switch to Candles, Line or Area to save analysis to your account.
    </div>
  ) : null;

  const focusTabs = fullscreen && Array.isArray(deskTabs) ? deskTabs : [];
  const activeDeskTab = focusTabs.some((tab) => tab.id === deskTab) ? deskTab : 'chart';
  const showingChart = activeDeskTab === 'chart';
  const activeDeskTabLabel = focusTabs.find((tab) => tab.id === activeDeskTab)?.label || '';
  const focusPaneCount = fullscreen && showingChart && (layout === 'quad' || layout === 'split')
    ? (layout === 'quad' ? 4 : 2)
    : 1;

  const focusTop = fullscreen ? (
    <FocusTopBar
      brandHref={brandHref}
      symbol={activeSymbol}
      symbolName={symbolName(activeSymbol)}
      timeframe={activeTimeframe}
      chartType={effectiveType}
      price={displayPrice}
      change={displayChange}
      status={status}
      showNoFeed={showNoFeed}
      showClosed={showClosed}
      showDelayed={showDelayed}
      feedState={feedState}
      indicators={railIndicatorCount}
      candle={lastCandle}
      tabs={focusTabs}
      activeTab={activeDeskTab}
      onTabChange={onDeskTabChange}
      onSymbolChange={changeSymbol}
      onTimeframeChange={changeTimeframe}
      onChartTypeChange={changeChartType}
      onIndicators={openIndicators}
      onGlyphs={() => setGlyphPickerOpen(true)}
      onSnapshot={handleSnapshot}
      onShare={handleShare}
      publicMode={publicMode}
      onOpenMarket={() => {
        // Desktop/tablet: the rails are already inline. Phone: open the
        // watchlist in the dismissible drawer, always starting on Markets.
        if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
          setFocusDrawerPanel('markets');
          setFocusRailOpen(true);
        } else {
          setFocusRailVisible((value) => !value);
        }
      }}
      onOpenNav={publicMode ? undefined : () => {
        try { window.dispatchEvent(new CustomEvent('tb:nav-open')); } catch { /* ignore */ }
      }}
      alertHref={publicMode ? '' : `/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`}
      replayActive={replayActive}
      onReplay={focusPaneCount === 1 ? toggleReplay : undefined}
      onUndo={railUndo}
      onRedo={railRedo}
      canUndo={railCanUndo}
      canRedo={railCanRedo}
      onSettings={openSettings}
      onCompare={openActions}
      compareSymbol={compareSymbol}
      layout={layout}
      onLayoutChange={onLayoutChange}
      onSaveLayout={desk?.onSaveLayout}
    />
  ) : null;

  const focusStatus = fullscreen ? (
    <FocusStatusBar
      status={status}
      source={sourceLabel(source)}
      feedState={feedState}
      bars={visibleCandles.length}
      totalBars={candles.length}
      replayActive={replayActive}
      objects={railDrawingsCount}
      timeframe={activeTimeframe}
      chartType={effectiveType}
      viewLabel={activeDeskTabLabel}
      workspace={desk?.workspace}
      publicMode={publicMode}
      onZoomIn={zoomInView}
      onZoomOut={zoomOutView}
      onResetView={resetView}
    />
  ) : null;

  const focusDesk = desk ? {
    ...desk,
    feed: sourceLabel(source),
    feedState,
    timeframe: activeTimeframe,
    chartType: effectiveType,
    price: displayPrice,
    change: displayChange,
    symbolName: symbolName(activeSymbol),
    onSelectSymbol: desk.onSelectSymbol || changeSymbol,
  } : null;

  // Split/quad inside the immersive deck. Each pane is a real chart engine,
  // not a screenshot, so symbols, timeframes, drawings and indicators keep
  // working without leaving fullscreen.
  const focusPaneItems = focusPaneCount > 1
    ? Array.from({ length: focusPaneCount }, (_, index) => {
        const pane = focusPanes?.[index];
        return {
          symbol: pane?.symbol || activeSymbol,
          tf: pane?.tf || activeTimeframe,
          chartType: pane?.chartType || effectiveType,
        };
      })
    : [];
  const focusMultiChart = focusPaneCount > 1 ? (
    <div className={`tb-focus-multi tb-focus-multi--${layout}`}>
      {focusPaneItems.map((pane, index) => (
        <section
          className={`tb-focus-pane${activePaneIndex === index ? ' is-active' : ''}`}
          key={index}
          onPointerDownCapture={() => activatePane(index)}
        >
          <div className="tb-focus-pane__head">
            <SymbolSearchPicker
              value={pane.symbol}
              onChange={(next) => onFocusPaneChange?.(index, { symbol: next })}
              buttonClassName="tb-focus-pane__symbol"
              dropdownClassName="!z-[180]"
            />
            <select
              value={pane.tf}
              onChange={(event) => onFocusPaneChange?.(index, { tf: event.target.value })}
              aria-label={`Pane ${index + 1} timeframe`}
              className="tb-focus-pane__tf"
            >
              {TIMEFRAME_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.options.map((option) => <option key={option} value={option}>{option}</option>)}
                </optgroup>
              ))}
            </select>
            <select
              value={pane.chartType}
              onChange={(event) => onFocusPaneChange?.(index, { chartType: event.target.value })}
              aria-label={`Pane ${index + 1} chart type`}
              className="tb-focus-pane__tf"
            >
              <ChartTypeOptions types={availableChartTypes} />
            </select>
          </div>
          <div className="tb-focus-pane__body">
            <TradingBibleChart
              symbol={pane.symbol}
              timeframe={pane.tf}
              chartType={pane.chartType}
              instanceKey={`pane-${index + 1}`}
              onSymbolChange={onFocusPaneChange ? (next) => onFocusPaneChange(index, { symbol: next }) : undefined}
              onTimeframeChange={onFocusPaneChange ? (next) => onFocusPaneChange(index, { tf: next }) : undefined}
              onChartTypeChange={onFocusPaneChange ? (next) => onFocusPaneChange(index, { chartType: next }) : undefined}
              height="h-full"
              compact
              paneMode
              allowFullscreen={false}
              showToolbar={false}
              showDrawingToolbar={false}
              sharedTool={tool}
              onSharedToolChange={setTool}
              sharedMagnet={magnet}
              onSharedMagnetChange={setMagnet}
              sharedLocked={locked}
              onSharedLockedChange={setLocked}
              sharedHideDrawings={hideDrawings}
              onSharedHideDrawingsChange={setHideDrawings}
              onPaneApi={registerPaneApi}
              paneIndex={index}
              publicMode={publicMode}
              showLegend={false}
              hidePicker
            />
          </div>
        </section>
      ))}
    </div>
  ) : null;

  // A split pane registers the controls the shared rail needs. The API object
  // is stable but reads live state, so status updates notify the rail without
  // retriggering registration on every render.
  paneApiLatestRef.current = {
    undo,
    redo,
    removeSelected,
    canUndo: dz.canUndo,
    canRedo: dz.canRedo,
    hasSelection: Boolean(selected),
    indicatorCount: indicators.length,
    drawingsCount: dz.drawings.length,
    openIndicators: () => setPickerOpen(true),
    openSettings: () => setSettingsOpen(true),
    openActions: () => setActionsOpen(true),
  };
  const buildPaneApi = useCallback(() => ({
    undo: () => paneApiLatestRef.current?.undo?.(),
    redo: () => paneApiLatestRef.current?.redo?.(),
    removeSelected: () => paneApiLatestRef.current?.removeSelected?.(),
    get canUndo() { return Boolean(paneApiLatestRef.current?.canUndo); },
    get canRedo() { return Boolean(paneApiLatestRef.current?.canRedo); },
    get hasSelection() { return Boolean(paneApiLatestRef.current?.hasSelection); },
    get indicatorCount() { return Number(paneApiLatestRef.current?.indicatorCount || 0); },
    get drawingsCount() { return Number(paneApiLatestRef.current?.drawingsCount || 0); },
    openIndicators: () => paneApiLatestRef.current?.openIndicators?.(),
    openSettings: () => paneApiLatestRef.current?.openSettings?.(),
    openActions: () => paneApiLatestRef.current?.openActions?.(),
  }), []);
  useEffect(() => {
    if (!onPaneApi) return undefined;
    onPaneApi(paneIndex, buildPaneApi());
    return () => onPaneApi(paneIndex, null);
  }, [buildPaneApi, onPaneApi, paneIndex]);
  useEffect(() => {
    if (!onPaneApi) return;
    onPaneApi(paneIndex, buildPaneApi());
  }, [buildPaneApi, onPaneApi, paneIndex, dz.canUndo, dz.canRedo, selected, indicators.length, dz.drawings.length]);

  const replayBar = replayActive ? (
    <ChartReplayBar
      symbol={activeSymbol}
      timeframe={activeTimeframe}
      candle={lastCandle}
      playing={replayPlaying}
      cursor={replayCursor || visibleCandles.length}
      total={candles.length}
      speed={replaySpeed}
      readOnly={publicMode}
      simCount={replayJournal.filter((entry) => entry.symbol === activeSymbol && entry.timeframe === activeTimeframe).length}
      onTogglePlay={toggleReplayPlay}
      onStepBack={() => stepReplay(-1)}
      onStepForward={() => stepReplay(1)}
      onSeek={seekReplay}
      onSpeedChange={setReplaySpeed}
      onRestart={restartReplay}
      onExit={exitReplay}
      onSim={simReplayTrade}
      onClearSim={clearReplayJournal}
    />
  ) : null;

  const zoomDock = fullscreen && showingChart && focusPaneCount === 1 ? (
    <div className="tb-chart-zoom-dock tb-focus-zoom" role="group" aria-label="Chart zoom">
      <button type="button" onClick={zoomOutView} title="Zoom out" aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></button>
      <button type="button" onClick={resetView} title="Fit chart to screen" aria-label="Fit chart to screen"><Crosshair className="h-4 w-4" /></button>
      <button type="button" onClick={zoomInView} title="Zoom in" aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></button>
    </div>
  ) : null;

  const content = (
    <div data-tb-chart-root={activeSymbol} className={`flex min-h-0 ${useLeftRail && !fullscreen ? 'flex-row' : 'flex-col'} overflow-hidden ${height === 'h-full' ? 'h-full' : ''} ${fullscreen ? `tb-chart-fullscreen tb-focus-root fixed z-[100] rounded-none border-0 ${publicMode ? 'inset-0' : 'tb-chart-fullscreen--app'}` : `rounded-xl border border-white/8 ${isLight ? 'bg-[#ffffff]' : 'bg-[#000000]'} ${className}`}`}>
      {fullscreen ? (
        <>
          {focusTop}
          <div className="tb-focus-body">
            {showingChart ? chartRail : null}
            {showingChart && focusDesk ? (
              <div className={`tb-focus-watch${focusWatchCollapsed ? ' is-collapsed' : ''}`}>
                {focusWatchCollapsed ? (
                  <button
                    type="button"
                    className="tb-focus-watch__expand"
                    onClick={() => setFocusWatchCollapsed(false)}
                    aria-label="Show watchlist"
                    title="Show watchlist"
                  >
                    <ChevronRight aria-hidden />
                    <span>Watchlist</span>
                  </button>
                ) : (
                  <FocusMarketRail
                    desk={focusDesk}
                    activeSymbol={activeSymbol}
                    onSelectSymbol={focusDesk.onSelectSymbol}
                    onCollapse={() => setFocusWatchCollapsed(true)}
                    panel="markets"
                    hideTabs
                    alertHref={publicMode ? '' : `/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`}
                  />
                )}
              </div>
            ) : null}
            <div className={`tb-focus-stage${showingChart ? '' : ' tb-focus-stage--panel'}`}>
              {showingChart && focusPaneCount === 1 ? railPanelNode : null}
              {showingChart && focusPaneCount === 1 ? drawingToolbar : null}
              {showingChart && focusPaneCount === 1 ? replayBar : null}
              {showingChart && focusPaneCount > 1 ? focusMultiChart : chartBody}
              {!showingChart ? (
                <div className="tb-focus-panel-overlay">
                  <div className="tb-focus-panel">
                    {deskPanel || <p className="tb-focus-panel__empty">This desk is not available on your plan.</p>}
                  </div>
                </div>
              ) : null}
            </div>
            {showingChart && focusDesk ? (
              <div className={`tb-focus-side${focusRailVisible ? '' : ' is-collapsed'}`}>
                {focusRailVisible ? (
                  <FocusMarketRail
                    desk={focusDesk}
                    activeSymbol={activeSymbol}
                    onSelectSymbol={focusDesk.onSelectSymbol}
                    panel={focusPanel}
                    onPanelChange={(next) => { setFocusPanel(next); setFocusRailVisible(true); }}
                    onClose={() => setFocusRailVisible(false)}
                    alertHref={publicMode ? '' : `/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`}
                    showMarketsTab={false}
                  />
                ) : null}
                <FocusSideRail
                  active={focusRailVisible ? focusPanel : ''}
                  onChange={(next) => {
                    if (focusRailVisible && focusPanel === next) {
                      setFocusRailVisible(false);
                      return;
                    }
                    setFocusPanel(next);
                    setFocusRailVisible(true);
                  }}
                />
              </div>
            ) : null}
          </div>
          {focusStatus}
          {zoomDock}
          {showingChart && focusRailOpen && focusDesk ? (
            <div className="tb-focus-drawer">
              <button type="button" className="tb-focus-drawer__backdrop" aria-label="Close market panel" onClick={() => setFocusRailOpen(false)} />
              <FocusMarketRail
                desk={focusDesk}
                activeSymbol={activeSymbol}
                onSelectSymbol={(next) => { focusDesk.onSelectSymbol?.(next); setFocusRailOpen(false); }}
                onClose={() => setFocusRailOpen(false)}
                panel={focusDrawerPanel}
                onPanelChange={setFocusDrawerPanel}
                alertHref={publicMode ? '' : `/app/alerts?symbol=${encodeURIComponent(activeSymbol)}`}
                mobile
              />
            </div>
          ) : null}
        </>
      ) : (
        <>
          {chartRail}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            {railPanelNode}
            {toolbar}
            {drawingToolbar}
            {replayBar}
            {chartBody}
            {footer}
            {tvNote}
          </div>
        </>
      )}
    </div>
  );

  const modals = (
    <>
      <GlyphPicker
        open={glyphPickerOpen}
        activeType={effectiveType}
        onSelect={(next) => { changeChartType(next); setGlyphPickerOpen(false); }}
        onClose={() => setGlyphPickerOpen(false)}
      />
      <IndicatorPicker open={pickerOpen} onClose={() => setPickerOpen(false)} indicators={indicators} setIndicators={setIndicators} />
      {settingsModal}
      {objectsModal}
      {templatesModal}
      {textModal}
      {actionsModal}
    </>
  );

  // The chart canvas sits inside transformed/overflow-clipped desk surfaces,
  // so fullscreen must portal to the body. Candle data is cached by
  // useCandles, which keeps that remount instant instead of blank.
  return fullscreen && typeof document !== 'undefined'
    ? createPortal(<>{content}{modals}</>, document.body)
    : <>{content}{modals}</>;
}
