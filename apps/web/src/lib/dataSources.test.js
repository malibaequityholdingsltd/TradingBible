import { describe, expect, it } from 'vitest';
import { DATA_SOURCES, SOURCE_RULES } from './dataSources';

describe('public data-source register', () => {
  it('has unique ids and covers every wired category', () => {
    const ids = DATA_SOURCES.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [
      'nasdaq', 'yahoo', 'cnbc', 'binance', 'coingecko', 'dexscreener',
      'us-treasury', 'world-bank', 'economic-calendar', 'fund-data',
    ]) {
      expect(ids).toContain(id);
    }
  });

  it('labels the economic calendar fallback honestly', () => {
    const calendar = DATA_SOURCES.find((source) => source.id === 'economic-calendar');
    expect(calendar.note).toMatch(/Nasdaq/);
    expect(calendar.note).toMatch(/labels the source/);
    expect(calendar.delay).toMatch(/fallback/);
  });

  it('keeps the source rules explicit', () => {
    expect(SOURCE_RULES).toHaveLength(5);
    expect(SOURCE_RULES.join(' ')).toMatch(/missing feed is a state/);
  });
});
