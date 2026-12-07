import { describe, expect, it } from 'vitest';
import { GLYPH_DEFINITIONS } from './definitions';
import {
  buildGlyphData,
  clamp,
  normalizeTimestamp,
  rollingExtreme,
  summarizeGlyphData,
} from './math';
import { drawGlyph, glyphWidth } from './render';
import { GlyphPaneView } from './GlyphPaneView';

function candles(count = 40) {
  let price = 100;
  return Array.from({ length: count }, (_, index) => {
    const open = price;
    const close = open + (index % 4 === 0 ? 1.4 : index % 3 === 0 ? -0.7 : 0.35);
    const high = Math.max(open, close) + 0.65;
    const low = Math.min(open, close) - 0.55;
    price = close;
    return {
      time: 1_700_000_000_000 + index * 60_000,
      open,
      high,
      low,
      close,
      volume: index % 7 === 0 ? 0 : 1_000 + index * 40,
    };
  });
}

function mockContext() {
  const operations = [];
  const record = (name) => (...args) => { operations.push([name, ...args]); };
  return {
    operations,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    save: record('save'),
    restore: record('restore'),
    beginPath: record('beginPath'),
    moveTo: record('moveTo'),
    lineTo: record('lineTo'),
    closePath: record('closePath'),
    fill: record('fill'),
    stroke: record('stroke'),
    arc: record('arc'),
    fillRect: record('fillRect'),
    strokeRect: record('strokeRect'),
    setLineDash: record('setLineDash'),
    quadraticCurveTo: record('quadraticCurveTo'),
    bezierCurveTo: record('bezierCurveTo'),
  };
}

describe('glyph data mathematics', () => {
  it('keeps rolling values causal when a future candle arrives', () => {
    const source = candles(36);
    const before = buildGlyphData(source, 'hexa', { lookback: 12 });
    const future = {
      time: source[source.length - 1].time + 60_000,
      open: 500,
      high: 900,
      low: 400,
      close: 880,
      volume: 999_999_999,
    };
    const after = buildGlyphData([...source, future], 'hexa', { lookback: 12 });
    before.forEach((bar, index) => {
      expect(after[index].metrics.rangeNorm).toBe(bar.metrics.rangeNorm);
      expect(after[index].metrics.volumeNorm).toBe(bar.metrics.volumeNorm);
      expect(after[index].metrics.momentumSigned).toBe(bar.metrics.momentumSigned);
      expect(after[index].metrics.volatilityNorm).toBe(bar.metrics.volatilityNorm);
    });
  });

  it('produces all 12 objects with finite OHLC and metrics', () => {
    const source = candles(50);
    GLYPH_DEFINITIONS.forEach((definition) => {
      const data = buildGlyphData(source, definition.id, { lookback: 16 });
      expect(data.length).toBe(source.length);
      const bar = data[30];
      expect(bar.glyphId).toBe(definition.id);
      ['open', 'high', 'low', 'close', 'volume'].forEach((key) => expect(Number.isFinite(bar[key])).toBe(true));
      ['rangeNorm', 'volumeNorm', 'volatilityNorm', 'momentumNorm', 'displacementNorm', 'contractionNorm'].forEach((key) => {
        expect(Number.isFinite(bar.metrics[key])).toBe(true);
        expect(bar.metrics[key]).toBeGreaterThanOrEqual(0);
      });
    });
  });

  it('handles zero volume without divide-by-zero or invented volume', () => {
    const source = candles(20).map((bar) => ({ ...bar, volume: 0 }));
    const data = buildGlyphData(source, 'orbit', { lookback: 8 });
    expect(data.length).toBe(20);
    data.forEach((bar) => {
      expect(bar.hasVolume).toBe(false);
      expect(bar.metrics.volumeNorm).toBe(0);
      expect(Number.isFinite(bar.metrics.volatilityNorm)).toBe(true);
    });
    expect(summarizeGlyphData(data)).toMatchObject({ hasVolume: false, tradeData: false, orderBook: false });
  });

  it('does not confirm a swing until the right-hand candles exist', () => {
    const source = Array.from({ length: 12 }, (_, index) => ({
      time: 1_700_000_000_000 + index * 60_000,
      open: 95,
      high: index === 3 ? 500 : 100,
      low: 90,
      close: 95,
      volume: 1_000,
    }));
    const data = buildGlyphData(source, 'fractal', { lookback: 8 });
    expect(data[3].swings.high).toBeNull();
    expect(data[4].swings.high).toBeNull();
    const confirmed = data[5].swings.high;
    expect(confirmed).not.toBeNull();
    expect(confirmed.price).toBe(500);
    expect(confirmed.index).toBe(3);
  });

  it('builds a bounded five-level OHLCV liquidity profile', () => {
    const data = buildGlyphData(candles(24), 'liquidity', { lookback: 10 });
    const profile = data[data.length - 1].liquidity;
    expect(profile.bins).toHaveLength(5);
    expect(profile.source).toContain('OHLCV volume profile');
    profile.bins.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    });
    expect(profile.high).toBeGreaterThan(profile.low);
  });

  it('generates deterministic particle geometry', () => {
    const first = buildGlyphData(candles(15), 'particle', { lookback: 10 });
    const second = buildGlyphData(candles(15), 'particle', { lookback: 10 });
    expect(first[12].particles).toEqual(second[12].particles);
  });

  it('returns explicit empty data for empty or invalid inputs', () => {
    expect(buildGlyphData([], 'prism')).toEqual([]);
    expect(buildGlyphData([{ time: 1, open: 0, high: 0, low: 0, close: 0 }], 'prism')).toEqual([]);
    expect(normalizeTimestamp(1_700_000_000_000)).toBe(1_700_000_000);
    expect(normalizeTimestamp('nope')).toBeNull();
  });

  it('exposes bounded rolling utilities', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(rollingExtreme([1, 9, 2, 3], 2)).toEqual([1, 9, 9, 3]);
  });
});

describe('glyph rendering', () => {
  it('draws every object without throwing and emits canvas operations', () => {
    const source = candles(30);
    GLYPH_DEFINITIONS.forEach((definition) => {
      const data = buildGlyphData(source, definition.id, { lookback: 12 });
      const ctx = mockContext();
      drawGlyph(ctx, data[20], 48, 12, (price) => 320 - price, {
        upColor: '#3ddc97',
        downColor: '#ff5c7a',
        neutralColor: '#d4af37',
        opacity: 0.9,
        showVolume: true,
        showVolatility: true,
        showMomentum: true,
      });
      expect(ctx.operations.length).toBeGreaterThan(0);
    });
  });

  it('uses high, low and close for price scale values', () => {
    const view = new GlyphPaneView('prism');
    expect(view.priceValueBuilder({ high: 110, low: 90, close: 105 })).toEqual([110, 90, 105]);
    expect(view.isWhitespace({ high: 110, low: 90, close: 105 })).toBe(false);
    expect(view.isWhitespace({ high: 110, low: 90, close: null })).toBe(true);
  });

  it('keeps glyph width inside readable bounds', () => {
    expect(glyphWidth(0, 1)).toBe(2);
    expect(glyphWidth(8, 1)).toBeGreaterThan(4);
    expect(glyphWidth(8, 1.8)).toBeGreaterThan(glyphWidth(8, 1));
    expect(glyphWidth(100, 1.8)).toBe(30);
  });
});
