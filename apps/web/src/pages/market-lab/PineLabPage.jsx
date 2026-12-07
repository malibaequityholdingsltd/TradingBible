import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Code2, Play, RotateCcw, Sparkles } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, Pill, Select, SourceLine, StatTile, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import { useCandles } from '@/hooks/useCandles';
import { ALL_SYMBOLS } from '@/lib/symbols';
import { evaluatePine } from '@/lib/pineLite';

const TIMEFRAMES = ['1h', '4h', '1d'];

const TREND_TEMPLATE = `//@version=6
indicator("EMA trend", overlay=true)

fast = ta.ema(close, 21)
slow = ta.ema(close, 55)

plot(fast, title="EMA 21", color=#d4af37)
plot(slow, title="EMA 55", color=#1e90ff)
plotshape(ta.crossover(fast, slow), title="Golden cross", color=#0ecb81)
plotshape(ta.crossunder(fast, slow), title="Death cross", color=#f6465d)`;

const RSI_TEMPLATE = `//@version=6
indicator("RSI levels", overlay=false)

rsi = ta.rsi(close, 14)

plot(rsi, title="RSI 14", color=#d4af37)
hline(70, color=#f6465d)
hline(30, color=#0ecb81)
plotshape(ta.crossover(rsi, 30), title="Oversold turn", color=#0ecb81)`;

const BREAKOUT_TEMPLATE = `//@version=6
indicator("20-bar breakout", overlay=true)

upper = ta.highest(high, 20)
lower = ta.lowest(low, 20)

plot(upper, title="Upper", color=#0ecb81)
plot(lower, title="Lower", color=#f6465d)
plotshape(ta.crossover(close, upper), title="Breakout", color=#d4af37)`;

const VOLUME_TEMPLATE = `//@version=6
indicator("Volume pulse", overlay=false)

vol = ta.sma(volume, 20)

plot(volume, title="Volume", color=#5e6673)
plot(vol, title="20-bar average", color=#d4af37)`;

const TEMPLATES = [
  { id: 'trend', label: 'Trend', source: TREND_TEMPLATE },
  { id: 'rsi', label: 'RSI', source: RSI_TEMPLATE },
  { id: 'breakout', label: 'Breakout', source: BREAKOUT_TEMPLATE },
  { id: 'volume', label: 'Volume', source: VOLUME_TEMPLATE },
];

function formatTime(value, interval) {
  const date = new Date(Number(value));
  if (Number.isNaN(date.getTime())) return '';
  if (interval === '1d' || interval === '1w') return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function PineLabPage() {
  const [symbol, setSymbol] = useState('BTCUSD');
  const [interval, setIntervalValue] = useState('1h');
  const [source, setSource] = useState(TREND_TEMPLATE);
  const [template, setTemplate] = useState('trend');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const autoRan = useRef('');
  const sourceRef = useRef(source);
  const executeRef = useRef(null);
  const { candles, status, source: candleSource, delayed, refresh } = useCandles(symbol, interval, { limit: 320, refreshMs: 60_000 });

  const execute = useCallback((script = source) => {
    setRunning(true);
    setError('');
    try {
      const next = evaluatePine(script, candles);
      setResult(next);
    } catch (err) {
      setResult(null);
      setError(String(err?.message || 'Script error'));
    } finally {
      setRunning(false);
    }
  }, [candles, source]);

  useEffect(() => { sourceRef.current = source; }, [source]);
  useEffect(() => { executeRef.current = execute; }, [execute]);
  useEffect(() => {
    if (!candles.length) return;
    const key = `${symbol}:${interval}`;
    if (autoRan.current === key) return;
    autoRan.current = key;
    executeRef.current?.(sourceRef.current);
  }, [candles, symbol, interval]);

  const chooseTemplate = (next) => {
    setTemplate(next.id);
    setSource(next.source);
    setResult(null);
    setError('');
  };

  const chartData = useMemo(() => {
    if (!result || !candles.length) return [];
    return candles.map((candle, index) => {
      const row = {
        time: Number(candle.time),
        close: Number(candle.close),
      };
      result.plots.forEach((plot, plotIndex) => {
        row[`p${plotIndex}`] = plot.values[index] ?? null;
      });
      return row;
    }).slice(-260);
  }, [candles, result]);

  const visibleStart = Math.max(0, candles.length - 260);
  const signals = useMemo(() => {
    if (!result || !candles.length) return [];
    return result.shapes.flatMap((shape) => {
      const out = [];
      for (let index = visibleStart; index < candles.length; index += 1) {
        if (shape.values[index]) {
          out.push({
            time: Number(candles[index].time),
            y: Number(candles[index].close),
            color: shape.color,
            title: shape.title,
          });
        }
      }
      return out;
    }).slice(-80);
  }, [candles, result, visibleStart]);

  const signalRows = useMemo(() => [...signals].reverse().slice(0, 8), [signals]);
  const plotCount = result?.plots?.length || 0;
  const hlineCount = result?.hlines?.length || 0;

  return (
    <MarketLabShell
      title="Pine Lab"
      description="Write and run a Pine-like indicator against real OHLC candles. PineLite supports a focused subset — series math, ta.* indicators, inputs, plot, hline and plotshape — and is explicit about what it cannot run."
      status={`${symbol} · ${interval} · ${candleSource || status}`}
      actions={
        <>
          <button onClick={() => execute(source)} disabled={!candles.length || running} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ex-accent)] px-3 py-2 text-xs font-bold text-[var(--ex-accent-ink)] disabled:opacity-40">
            <Play className="h-3.5 w-3.5" /> Run script
          </button>
          <button onClick={refresh} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
            <RotateCcw className="h-3.5 w-3.5" /> Reload bars
          </button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Bars" value={String(candles.length)} sub={`${symbol} · ${interval}`} tone="gold" />
          <StatTile label="Plots" value={String(plotCount)} sub={`${hlineCount} hlines`} />
          <StatTile label="Signals" value={String(signals.length)} sub="visible range" tone={signals.length ? 'up' : 'default'} />
          <StatTile label="Script" value={result?.overlay ? 'Overlay' : 'Panel'} sub={result?.title || 'not run'} />
        </div>

        <div className="grid gap-3 xl:grid-cols-[1fr_440px]">
          <Panel
            title={result?.title || 'Chart output'}
            sub={`${candleSource || '# feed'} · ${candles.length} candles · ${plotCount} plots`}
            actions={<SourceLine source={candleSource || 'candles'} delayed={delayed} count={candles.length} />}
            padded={false}
          >
            {status === 'loading' ? <Loading label="Loading candles…" /> : status === 'error' && !candles.length ? <div className="p-3.5"><Unavailable reason="Candles could not be loaded for this symbol." onRetry={refresh} /></div> : !result ? (
              <div className="grid place-items-center px-4 py-16 text-center">
                <div>
                  <Code2 className="mx-auto h-7 w-7 text-[var(--ex-accent)]" />
                  <p className="mt-2 text-sm font-semibold text-[var(--ex-text)]">Run the script to draw it</p>
                  <p className="mt-1 max-w-sm text-xs text-[var(--ex-muted)]">The editor is prefilled with an EMA trend example. Press Run script, or switch templates.</p>
                </div>
              </div>
            ) : (
              <div className="h-[420px] p-3.5">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid stroke="var(--ex-line)" strokeDasharray="2 4" vertical={false} />
                    <XAxis dataKey="time" tickFormatter={(value) => formatTime(value, interval)} stroke="var(--ex-muted)" tick={{ fontSize: 9, fill: 'var(--ex-muted)' }} minTickGap={38} />
                    <YAxis domain={['auto', 'auto']} stroke="var(--ex-muted)" tick={{ fontSize: 9, fill: 'var(--ex-muted)' }} width={52} tickFormatter={(v) => Number(v).toFixed(Math.abs(v) < 10 ? 2 : 0)} />
                    <Tooltip
                      contentStyle={{ background: 'var(--ex-panel)', border: '1px solid var(--ex-line)', borderRadius: 8, fontSize: 10, color: 'var(--ex-text)' }}
                      labelStyle={{ color: 'var(--ex-text)' }}
                      itemStyle={{ color: 'var(--ex-text-2)' }}
                      labelFormatter={(value) => formatTime(value, interval)}
                    />
                    {result.overlay && <Area type="monotone" dataKey="close" name="Close" stroke="var(--ex-muted)" fill="rgba(94,102,115,.12)" strokeWidth={1.2} dot={false} />}
                    {result.plots.map((plot, index) => (
                      <Line key={`${plot.title}:${index}`} type="monotone" dataKey={`p${index}`} name={plot.title} stroke={plot.color} strokeWidth={plot.width} dot={false} connectNulls />
                    ))}
                    {result.hlines.map((line, index) => (
                      <ReferenceLine key={`h:${index}`} y={line.value} stroke={line.color} strokeDasharray="4 4" />
                    ))}
                    {result.overlay && signals.map((signal, index) => (
                      <ReferenceDot key={`${signal.time}:${index}`} x={signal.time} y={signal.y} r={3.2} fill={signal.color} stroke="none" />
                    ))}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
            {signals.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-[var(--ex-line)] px-3.5 py-2.5">
                <Pill tone="gold">{signals.length} markers</Pill>
                {result?.shapes.map((shape, index) => <Pill key={`${shape.title}:${index}`} tone="muted"><span className="h-1.5 w-1.5 rounded-full" style={{ background: shape.color }} /> {shape.title}</Pill>)}
                {!result?.overlay && <span className="text-[10px] text-[var(--ex-muted)]">Signal dots are only drawn on price overlays.</span>}
              </div>
            )}
          </Panel>

          <Panel title="Script editor" sub="PineLite subset · browser-local" padded={false}>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--ex-line)] px-3 py-2.5">
              {TEMPLATES.map((item) => (
                <button key={item.id} onClick={() => chooseTemplate(item)} className={`rounded-md px-2 py-1 text-[10px] font-semibold ${template === item.id ? 'bg-[var(--ex-accent)]/15 text-[var(--ex-accent)]' : 'border border-[var(--ex-line)] text-[var(--ex-muted)] hover:text-[var(--ex-text)]'}`}>{item.label}</button>
              ))}
              <span className="ml-auto inline-flex items-center gap-1 text-[9px] text-[var(--ex-faint)]"><Sparkles className="h-3 w-3" /> v6-style subset</span>
            </div>
            <textarea
              value={source}
              onChange={(event) => { setSource(event.target.value); setTemplate(''); }}
              spellCheck={false}
              className="min-h-[330px] w-full resize-y bg-[var(--ex-bg)] px-3 py-3 font-mono text-[11px] leading-relaxed text-[var(--ex-text)] outline-none"
              aria-label="PineLite script"
            />
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ex-line)] px-3 py-2.5">
              <Select value={symbol} onChange={setSymbol} ariaLabel="Symbol" options={ALL_SYMBOLS.slice(0, 160).map((item) => ({ id: item.symbol, label: `${item.symbol} · ${item.name}` }))} className="max-w-[190px]" />
              <Select value={interval} onChange={setIntervalValue} ariaLabel="Timeframe" options={TIMEFRAMES.map((t) => ({ id: t, label: t }))} />
              <button onClick={() => execute(source)} disabled={!candles.length || running} className="ml-auto rounded-lg bg-[var(--ex-accent)] px-3 py-2 text-[10px] font-bold text-[var(--ex-accent-ink)] disabled:opacity-40">Run</button>
            </div>
            {error && <div className="border-t border-[var(--ex-down)]/25 bg-[var(--ex-down)]/10 px-3 py-2.5 font-mono text-[10px] leading-relaxed text-[var(--ex-down)]">{error}</div>}
          </Panel>
        </div>

        {signalRows.length > 0 && (
          <Panel title="Recent signals" sub="Most recent first">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {signalRows.map((signal, index) => (
                <div key={`${signal.time}:${index}`} className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-2.5">
                  <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: signal.color }} /><span className="text-[10px] font-semibold text-[var(--ex-text)]">{signal.title}</span></div>
                  <div className="mt-1 font-mono text-[9px] text-[var(--ex-muted)]">{formatTime(signal.time, interval)} · ${Number(signal.y).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </Panel>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <Panel title="What PineLite supports">
            <div className="grid gap-2 text-[11px] leading-relaxed text-[var(--ex-muted)]">
              <p><strong className="text-[var(--ex-text-2)]">Series:</strong> open, high, low, close, volume, bar_index, time, history references such as <code className="font-mono text-[var(--ex-accent)]">close[1]</code>.</p>
              <p><strong className="text-[var(--ex-text-2)]">Indicators:</strong> ta.sma, ta.ema, ta.rsi, ta.atr, ta.crossover, ta.crossunder, ta.highest, ta.lowest.</p>
              <p><strong className="text-[var(--ex-text-2)]">Math:</strong> arithmetic, comparisons, and/or/not, ternary, math.abs/round/sqrt/min/max/pow, nz.</p>
              <p><strong className="text-[var(--ex-text-2)]">Output:</strong> plot, hline, plotshape, indicator/strategy declarations (strategy orders are rejected). inputs: input.int, input.float, input.bool, input.source.</p>
            </div>
          </Panel>
          <Panel title="What it is not">
            <div className="grid gap-2 text-[11px] leading-relaxed text-[var(--ex-muted)]">
              <p>This is not TradingView Pine Script and does not execute existing .pine scripts. There are no loops, arrays, objects, libraries, request.security, strategy broker emulation or drawing objects.</p>
              <p>The editor never sends your script anywhere. It is compiled and evaluated in this browser against the loaded candle set.</p>
              <p>Do not paste secrets or private code you do not want in browser memory. Treat outputs as research, not as an execution engine.</p>
            </div>
          </Panel>
        </div>
      </div>
    </MarketLabShell>
  );
}
