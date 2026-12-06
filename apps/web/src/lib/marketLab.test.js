import { describe, expect, it } from 'vitest';
import {
  blackScholes, buildPortfolio, fmtCompact, fmtPct, normCdf, payoffAtExpiry, portfolioTotals,
} from './marketLab';

describe('marketLab formatting', () => {
  it('formats finite values and refuses to invent numbers for gaps', () => {
    expect(fmtCompact(1_250_000_000)).toBe('1.25B');
    expect(fmtCompact(12_500)).toBe('12.5K');
    expect(fmtCompact(null)).toBe('—');
    expect(fmtPct(1.234)).toBe('+1.23%');
    expect(fmtPct(-0.5)).toBe('-0.50%');
    expect(fmtPct(undefined)).toBe('—');
  });
});

describe('portfolio ledger', () => {
  const transactions = [
    { date: '2026-01-01', symbol: 'aapl', side: 'buy', quantity: 10, price: 100, fees: 1 },
    { date: '2026-01-02', symbol: 'AAPL', side: 'buy', quantity: 10, price: 120, fees: 1 },
    { date: '2026-01-03', symbol: 'AAPL', side: 'sell', quantity: 5, price: 150, fees: 1 },
  ];

  it('tracks average cost, fees, realised and unrealised P&L', () => {
    const [position] = buildPortfolio(transactions, { AAPL: { price: 160, changePercent: 2.5 } });
    expect(position.symbol).toBe('AAPL');
    expect(position.quantity).toBe(15);
    expect(position.cost).toBeCloseTo(1651.5, 6);
    expect(position.avgPrice).toBeCloseTo(110.1, 6);
    expect(position.realised).toBeCloseTo(198.5, 6);
    expect(position.marketValue).toBe(2400);
    expect(position.unrealised).toBeCloseTo(748.5, 6);
    expect(position.totalPnl).toBeCloseTo(947, 6);

    const totals = portfolioTotals([position]);
    expect(totals.totalValue).toBe(2400);
    expect(totals.totalCost).toBeCloseTo(1651.5, 6);
    expect(totals.returnPercent).toBeCloseTo((947 / 1651.5) * 100, 6);
    expect(totals.positions).toBe(1);
  });

  it('does not let a sell create a negative position or a fake realised gain', () => {
    const [position] = buildPortfolio([
      { date: '2026-02-01', symbol: 'MSFT', side: 'sell', quantity: 10, price: 400, fees: 1 },
    ]);
    expect(position.quantity).toBe(0);
    expect(position.cost).toBe(0);
    expect(position.realised).toBe(0);
    expect(position.marketValue).toBe(0);
  });

  it('keeps an unpriced position visible without inventing a market value', () => {
    const [position] = buildPortfolio([
      { date: '2026-03-01', symbol: 'PRIVATE', side: 'buy', quantity: 2, price: 50, fees: 0 },
    ]);
    expect(position.quantity).toBe(2);
    expect(position.price).toBeNull();
    expect(position.marketValue).toBeNull();
    expect(position.unrealised).toBeNull();
    expect(portfolioTotals([position]).totalValue).toBe(0);
  });
});

describe('options model', () => {
  it('approximates the standard normal CDF', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 5);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1.96)).toBeCloseTo(0.025, 3);
  });

  it('prices calls and puts with put-call parity', () => {
    const call = blackScholes('call', 100, 100, 1, 0.05, 0.2);
    const put = blackScholes('put', 100, 100, 1, 0.05, 0.2);
    expect(call).toBeCloseTo(10.4506, 3);
    expect(put).toBeCloseTo(5.5735, 3);
    expect(call - put).toBeCloseTo(100 - 100 * Math.exp(-0.05), 6);
  });

  it('falls back to intrinsic value at or before expiry', () => {
    expect(blackScholes('call', 120, 100, 0, 0.05, 0.2)).toBe(20);
    expect(blackScholes('put', 80, 100, 0, 0.05, 0.2)).toBe(20);
    expect(blackScholes('call', 80, 100, 1, 0.05, 0)).toBe(0);
  });

  it('computes a bounded bull call spread payoff', () => {
    const legs = [
      { type: 'call', side: 'buy', strike: 100, premium: 5, quantity: 1 },
      { type: 'call', side: 'sell', strike: 110, premium: 3, quantity: 1 },
    ];
    expect(payoffAtExpiry(legs, 90)).toBe(-200);
    expect(payoffAtExpiry(legs, 105)).toBe(300);
    expect(payoffAtExpiry(legs, 120)).toBe(800);
  });

  it('handles short legs and multiple contracts', () => {
    const legs = [
      { type: 'put', side: 'sell', strike: 100, premium: 4, quantity: 2 },
    ];
    expect(payoffAtExpiry(legs, 110)).toBe(800);
    expect(payoffAtExpiry(legs, 90)).toBe(-1200);
  });
});
