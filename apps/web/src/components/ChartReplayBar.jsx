// In-chart market replay. Replay is a mode of the chart, not a separate desk:
// it slices the loaded candle feed at a cursor and keeps every drawing,
// indicator and viewport control on the same canvas. Practice fills are
// stored in their own local journal and never touch the real ledger.
import React from 'react';
import {
  History, Pause, Play, RotateCcw, SkipBack, SkipForward, Trash2, X,
} from 'lucide-react';

function fmtTime(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const date = new Date(n > 1e12 ? n : n * 1000);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 2 : 5 });
}

export default function ChartReplayBar({
  symbol,
  timeframe,
  candle,
  playing,
  cursor,
  total,
  speed,
  readOnly = false,
  simCount = 0,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onSeek,
  onSpeedChange,
  onRestart,
  onExit,
  onSim,
  onClearSim,
}) {
  const max = Math.max(2, total || 2);
  const atEnd = cursor >= total;
  return (
    <div className="tb-replay-bar" role="region" aria-label="Chart replay controls">
      <div className="tb-replay-bar__identity">
        <span className="tb-replay-bar__badge"><History aria-hidden /> Replay</span>
        <span className="tb-replay-bar__instrument">{symbol} · {timeframe}</span>
        <span className="tb-replay-bar__stamp">
          {candle ? fmtTime(candle.time) : 'Waiting for candles'}
          {candle ? <b> · C {fmtPrice(candle.close)}</b> : null}
        </span>
      </div>

      <div className="tb-replay-bar__transport" role="group" aria-label="Replay transport">
        <button type="button" onClick={onRestart} className="tb-replay-bar__btn" title="Restart replay" aria-label="Restart replay">
          <RotateCcw aria-hidden />
        </button>
        <button type="button" onClick={onStepBack} className="tb-replay-bar__btn" title="Step back one candle" aria-label="Step back one candle">
          <SkipBack aria-hidden />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          className="tb-replay-bar__btn tb-replay-bar__btn--play"
          title={playing ? 'Pause replay' : atEnd ? 'Replay again' : 'Play replay'}
          aria-label={playing ? 'Pause replay' : 'Play replay'}
          aria-pressed={playing}
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <button type="button" onClick={onStepForward} className="tb-replay-bar__btn" title="Step forward one candle" aria-label="Step forward one candle">
          <SkipForward aria-hidden />
        </button>
      </div>

      <input
        type="range"
        className="tb-replay-bar__range"
        aria-label="Replay position"
        min="2"
        max={max}
        value={Math.min(Math.max(2, cursor || 2), max)}
        onChange={(event) => onSeek(Number(event.target.value))}
      />

      <span className="tb-replay-bar__count" aria-live="polite">{cursor || 0}<i>/</i>{total || 0}</span>

      <label className="tb-replay-bar__speed">
        <span className="sr-only">Replay speed</span>
        <select value={speed} onChange={(event) => onSpeedChange(Number(event.target.value))} aria-label="Replay speed">
          <option value={0.5}>0.5×</option>
          <option value={1}>1×</option>
          <option value={2}>2×</option>
          <option value={4}>4×</option>
        </select>
      </label>

      {readOnly ? (
        <span className="tb-replay-bar__readonly">Read-only replay</span>
      ) : (
        <div className="tb-replay-bar__sim" role="group" aria-label="Practice replay trade">
          <button type="button" onClick={() => onSim?.('buy')} className="tb-replay-bar__sim-btn is-buy">Sim buy</button>
          <button type="button" onClick={() => onSim?.('sell')} className="tb-replay-bar__sim-btn is-sell">Sim sell</button>
          {simCount > 0 ? (
            <button type="button" onClick={onClearSim} className="tb-replay-bar__sim-clear" title="Clear practice journal" aria-label="Clear practice journal">
              {simCount} <Trash2 aria-hidden />
            </button>
          ) : null}
        </div>
      )}

      <button type="button" onClick={onExit} className="tb-replay-bar__exit" title="Exit replay and return to the live chart" aria-label="Exit replay and return to the live chart">
        <X aria-hidden />
      </button>
    </div>
  );
}
