// TradingBible Glyph Engine — causal market-data mathematics.
//
// Every rolling value used by a glyph is calculated from the current candle
// and earlier candles only. Nothing here peeks at a future bar, and no
// transaction or order-book data is manufactured from OHLCV.

import { glyphDefinition } from './definitions';

const EPSILON = 1e-12;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function finiteOr(value, fallback = null) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function normalizeTimestamp(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.floor(number > 1e12 ? number / 1000 : number);
}

export function rollingExtreme(values, window, { absolute = false, priorOnly = false } = {}) {
  const size = Math.max(1, Math.round(Number(window) || 1));
  return values.map((_, index) => {
    const end = priorOnly ? index - 1 : index;
    const start = Math.max(0, end - size + 1);
    let extreme = 0;
    for (let cursor = start; cursor <= end; cursor += 1) {
      const raw = Number(values[cursor]);
      if (!Number.isFinite(raw)) continue;
      const value = absolute ? Math.abs(raw) : raw;
      if (value > extreme) extreme = value;
    }
    return extreme;
  });
}

export function rollingAverage(values, window, { priorOnly = false } = {}) {
  const size = Math.max(1, Math.round(Number(window) || 1));
  return values.map((_, index) => {
    const end = priorOnly ? index - 1 : index;
    const start = Math.max(0, end - size + 1);
    if (end < start) return 0;
    let total = 0;
    let count = 0;
    for (let cursor = start; cursor <= end; cursor += 1) {
      const value = Number(values[cursor]);
      if (!Number.isFinite(value)) continue;
      total += value;
      count += 1;
    }
    return count ? total / count : 0;
  });
}

export function rollingStdDev(values, window) {
  const size = Math.max(1, Math.round(Number(window) || 1));
  const averages = rollingAverage(values, size);
  return values.map((_, index) => {
    const start = Math.max(0, index - size + 1);
    let total = 0;
    let count = 0;
    for (let cursor = start; cursor <= index; cursor += 1) {
      const value = Number(values[cursor]);
      if (!Number.isFinite(value)) continue;
      total += (value - averages[index]) ** 2;
      count += 1;
    }
    return count ? Math.sqrt(total / count) : 0;
  });
}

export function normalizeWindowed(values, window, { signed = false } = {}) {
  const maxima = rollingExtreme(values, window, { absolute: true });
  return values.map((value, index) => {
    const max = maxima[index];
    if (!(max > EPSILON)) return 0;
    const normalized = Number(value) / max;
    return clamp(signed ? normalized : Math.abs(normalized), signed ? -1 : 0, 1);
  });
}

function cleanCandles(candles) {
  if (!Array.isArray(candles)) return [];
  const rows = [];
  candles.forEach((candle) => {
    const time = normalizeTimestamp(candle?.time);
    const open = finiteOr(candle?.open);
    const high = finiteOr(candle?.high);
    const low = finiteOr(candle?.low);
    const close = finiteOr(candle?.close);
    if (time == null || open == null || high == null || low == null || close == null) return;
    if (!(open > 0 && high > 0 && low > 0 && close > 0)) return;
    const volumeRaw = finiteOr(candle?.volume, 0);
    const volume = volumeRaw > 0 ? volumeRaw : 0;
    rows.push({
      time,
      open,
      high: Math.max(high, open, close),
      low: Math.min(low, open, close),
      close,
      volume,
      hasVolume: volume > 0,
    });
  });
  return rows.sort((left, right) => left.time - right.time);
}

function trueRanges(rows) {
  return rows.map((row, index) => {
    if (index === 0) return row.high - row.low;
    const previousClose = rows[index - 1].close;
    return Math.max(
      row.high - row.low,
      Math.abs(row.high - previousClose),
      Math.abs(row.low - previousClose),
    );
  });
}

function swingState(rows) {
  const right = 2;
  const left = 2;
  const high = new Array(rows.length).fill(null);
  const low = new Array(rows.length).fill(null);
  let lastHigh = null;
  let lastLow = null;

  for (let index = 0; index < rows.length; index += 1) {
    const center = index - right;
    if (center >= left) {
      let isHigh = true;
      let isLow = true;
      for (let cursor = center - left; cursor <= center + right; cursor += 1) {
        if (cursor === center) continue;
        if (rows[cursor].high >= rows[center].high) isHigh = false;
        if (rows[cursor].low <= rows[center].low) isLow = false;
      }
      if (isHigh) {
        lastHigh = {
          price: rows[center].high,
          index: center,
          confirmedAt: index,
          age: index - center,
        };
      }
      if (isLow) {
        lastLow = {
          price: rows[center].low,
          index: center,
          confirmedAt: index,
          age: index - center,
        };
      }
    }
    high[index] = lastHigh ? { ...lastHigh, age: index - lastHigh.index } : null;
    low[index] = lastLow ? { ...lastLow, age: index - lastLow.index } : null;
  }
  return { high, low };
}

function branchState(rows, index) {
  return [1, 2, 4].map((period) => {
    const start = Math.max(0, index - period + 1);
    let high = -Infinity;
    let low = Infinity;
    for (let cursor = start; cursor <= index; cursor += 1) {
      high = Math.max(high, rows[cursor].high);
      low = Math.min(low, rows[cursor].low);
    }
    return { period, high, low };
  });
}

// A standard OHLCV volume profile approximation: each candle's volume is
// spread evenly over its own high-low range, then aggregated into five price
// levels. It is explicitly not order-book depth and not a transaction tape.
function liquidityProfile(rows, index, lookback) {
  const start = Math.max(0, index - lookback + 1);
  let low = Infinity;
  let high = -Infinity;
  for (let cursor = start; cursor <= index; cursor += 1) {
    low = Math.min(low, rows[cursor].low);
    high = Math.max(high, rows[cursor].high);
  }
  if (!Number.isFinite(low) || !Number.isFinite(high) || high <= low) {
    return { low: 0, high: 0, bins: [0, 0, 0, 0, 0], source: 'OHLCV volume profile · uniform within candle range' };
  }
  const bins = [0, 0, 0, 0, 0];
  const step = (high - low) / bins.length;
  for (let cursor = start; cursor <= index; cursor += 1) {
    const row = rows[cursor];
    if (!(row.volume > 0)) continue;
    const first = clamp(Math.floor((row.low - low) / step), 0, bins.length - 1);
    const last = clamp(Math.floor((row.high - low) / step), 0, bins.length - 1);
    const span = last - first + 1;
    for (let bin = first; bin <= last; bin += 1) {
      bins[bin] += row.volume / span;
    }
  }
  const max = Math.max(...bins, EPSILON);
  return {
    low,
    high,
    bins: bins.map((value) => clamp(value / max, 0, 1)),
    source: 'OHLCV volume profile · uniform within candle range',
  };
}

function hashNumber(value) {
  let hash = 2166136261 >>> 0;
  const text = String(value);
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function particleState(row, index) {
  if (!(row.volume > 0)) return [];
  const random = mulberry32(hashNumber(`${row.time}:${index}`));
  const count = 6 + Math.round((row.metrics?.volumeNorm ?? 0) * 12);
  return Array.from({ length: count }, () => ({
    u: random() - 0.5,
    v: random(),
    radius: 0.35 + random() * 0.9,
    alpha: 0.28 + random() * 0.55,
  }));
}

export function buildGlyphData(candles, glyphId, options = {}) {
  const definition = glyphDefinition(glyphId);
  const rows = cleanCandles(candles);
  if (!definition || !rows.length) return [];

  const lookback = Math.round(clamp(Number(options.lookback) || 20, 4, 120));
  const ranges = rows.map((row) => row.high - row.low);
  const bodies = rows.map((row) => Math.abs(row.close - row.open));
  const volumes = rows.map((row) => row.volume);
  const closes = rows.map((row) => row.close);
  const trueRange = trueRanges(rows);
  const atr = rollingAverage(trueRange, Math.min(lookback, 14));
  const volatility = rows.map((row, index) => (row.close > 0 ? atr[index] / row.close : 0));
  const momentumRaw = rows.map((row, index) => {
    const base = closes[index - lookback];
    return index >= lookback && base > 0 ? (row.close - base) / base : 0;
  });
  const displacementRaw = rows.map((row, index) => {
    const previous = index > 0 ? closes[index - 1] : row.open;
    return row.close - previous;
  });

  const rangeNorm = normalizeWindowed(ranges, lookback);
  const volumeNorm = normalizeWindowed(volumes, lookback);
  const volatilityNorm = normalizeWindowed(volatility, lookback);
  const momentumSigned = normalizeWindowed(momentumRaw, lookback, { signed: true });
  const momentumNorm = momentumSigned.map((value) => Math.abs(value));
  const displacementNorm = normalizeWindowed(displacementRaw, lookback);
  const priorAverageRange = rollingAverage(ranges, lookback, { priorOnly: true });

  // Expensive object-specific structures are only built for the object that
  // uses them. The chart may hold 20,000 bars; a particle cloud or volume
  // profile should not be allocated for every other glyph.
  const needsSwings = definition.id === 'fractal';
  const needsLiquidity = definition.id === 'liquidity';
  const needsParticles = definition.id === 'particle';
  const needsSpectrum = definition.id === 'spectrum';
  const swings = needsSwings ? swingState(rows) : null;

  return rows.map((row, index) => {
    const range = ranges[index];
    const body = bodies[index];
    const previousClose = index > 0 ? closes[index - 1] : row.open;
    const contraction = priorAverageRange[index] > EPSILON ? range / priorAverageRange[index] : 1;
    const metrics = {
      range,
      body,
      bodyNorm: range > EPSILON ? clamp(body / range, 0, 1) : 0,
      rangeNorm: rangeNorm[index],
      volumeNorm: volumeNorm[index],
      volatilityNorm: volatilityNorm[index],
      momentumNorm: momentumNorm[index],
      momentumSigned: momentumSigned[index],
      displacementNorm: displacementNorm[index],
      contraction,
      contractionNorm: clamp((contraction - 0.5) / 1.5, 0, 1),
      closePosition: range > EPSILON ? clamp((row.close - row.low) / range, 0, 1) : 0.5,
    };
    const entry = {
      time: row.time,
      open: row.open,
      high: row.high,
      low: row.low,
      close: row.close,
      volume: row.volume,
      previousClose,
      hasVolume: row.hasVolume,
      direction: row.close >= row.open ? 'up' : 'down',
      metrics,
      swings: needsSwings
        ? { high: swings.high[index], low: swings.low[index] }
        : null,
      branches: needsSwings ? branchState(rows, index) : [],
      liquidity: needsLiquidity ? liquidityProfile(rows, index, lookback) : null,
      spectrum: needsSpectrum ? [rangeNorm[index], volumeNorm[index], volatilityNorm[index], momentumNorm[index]] : null,
      seed: hashNumber(`${row.time}:${index}`),
      glyphId: definition.id,
      dataClass: definition.dataClass,
    };
    entry.particles = needsParticles ? particleState(entry, index) : [];
    return entry;
  });
}

export function summarizeGlyphData(data) {
  if (!Array.isArray(data) || !data.length) {
    return {
      bars: 0,
      volumeBars: 0,
      hasVolume: false,
      tradeData: false,
      orderBook: false,
      profileSource: 'unavailable',
    };
  }
  const volumeBars = data.filter((row) => row.hasVolume).length;
  return {
    bars: data.length,
    volumeBars,
    hasVolume: volumeBars > 0,
    tradeData: false,
    orderBook: false,
    profileSource: data[data.length - 1]?.liquidity?.source || 'unavailable',
  };
}
