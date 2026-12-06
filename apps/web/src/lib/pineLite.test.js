import { describe, expect, it } from 'vitest';
import { evaluatePine, seriesAt } from './pineLite';

function candlesFromCloses(closes) {
  return closes.map((close, index) => ({
    time: 1_700_000_000_000 + index * 3_600_000,
    open: close - 0.2,
    high: close + 0.5,
    low: close - 0.5,
    close,
    volume: 100 + index,
  }));
}

const rising = candlesFromCloses(Array.from({ length: 60 }, (_, i) => i + 1));

describe('PineLite evaluator', () => {
  it('evaluates indicators, inputs, plots, hlines and shapes', () => {
    const result = evaluatePine(`
      //@version=6
      indicator("Test trend", overlay=true)
      len = input.int(3, "Length")
      fast = ta.sma(close, len)
      slow = ta.sma(close, 5)
      r = ta.rsi(close, 14)
      a = ta.atr(14)
      plot(fast, title="Fast", color=#d4af37)
      plot(slow, title="Slow", color=#1e90ff)
      plotshape(ta.crossover(fast, slow), title="Buy", color=#0ecb81)
      hline(70, color=#f6465d)
    `, rising);

    expect(result.title).toBe('Test trend');
    expect(result.overlay).toBe(true);
    expect(result.plots).toHaveLength(2);
    expect(result.plots[0].title).toBe('Fast');
    expect(result.plots[0].color).toBe('#d4af37');
    expect(result.hlines).toHaveLength(1);
    expect(result.hlines[0].value).toBe(70);
    expect(result.shapes).toHaveLength(1);
    expect(seriesAt(result.plots[0].values, 0)).toBeNull();
    expect(seriesAt(result.plots[0].values, 2)).toBe(2);
    expect(seriesAt(result.plots[0].values, 3)).toBe(3);
    expect(seriesAt(result.plots[1].values, 4)).toBe(3);
    expect(seriesAt(result.variables.r, 14)).toBe(100);
    expect(seriesAt(result.variables.a, 13)).toBeGreaterThan(0);
  });

  it('supports history references, nz, math and ternary expressions', () => {
    const result = evaluatePine(`
      indicator("Math")
      prev = close[1]
      safe = nz(prev, 0)
      spread = math.max(high, close) - math.min(low, close)
      flag = close > open ? 1 : 0
      plot(safe, title="Safe")
      plot(spread, title="Spread")
      plot(flag, title="Flag")
    `, rising);

    expect(seriesAt(result.variables.safe, 0)).toBe(0);
    expect(seriesAt(result.variables.safe, 1)).toBe(1);
    expect(seriesAt(result.variables.spread, 0)).toBe(1);
    expect(seriesAt(result.variables.flag, 0)).toBe(1);
  });

  it('detects a real crossover on a falling-then-rising series', () => {
    const candles = candlesFromCloses([5, 4, 3, 4, 5]);
    const result = evaluatePine(`
      indicator("Cross")
      avg = ta.sma(close, 3)
      plot(avg, title="Average")
      plotshape(ta.crossover(close, avg), title="Cross up")
      plotshape(ta.crossunder(close, avg), title="Cross down")
    `, candles);

    expect(result.shapes[0].values[3]).toBe(true);
    expect(result.shapes[0].values.filter(Boolean)).toHaveLength(1);
    expect(result.shapes[1].values.filter(Boolean)).toHaveLength(0);
  });

  it('rejects unsafe identifiers and strategy orders', () => {
    expect(() => evaluatePine(`
      indicator("Unsafe")
      x = window
      plot(x)
    `, rising)).toThrow(/not allowed/);

    expect(() => evaluatePine(`
      strategy("Orders", overlay=true)
      strategy.entry("Long", strategy.long)
    `, rising)).toThrow(/outside the PineLite subset/);
  });

  it('rejects unsupported functions and scripts with no output', () => {
    expect(() => evaluatePine(`
      indicator("Unsupported")
      plot(request.security(close, "1D"))
    `, rising)).toThrow(/Unsupported function/);

    expect(() => evaluatePine(`
      indicator("Empty")
      x = close
    `, rising)).toThrow(/no plot, hline or plotshape output/);
  });

  it('reports the failing source line', () => {
    expect(() => evaluatePine(`
      indicator("Broken")
      x = ta.ema(close, 21)
      plot(x, title="x")
      y = unknownFunction(close)
    `, rising)).toThrow(/Line 5/);
  });
});
