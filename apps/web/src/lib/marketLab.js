// Shared formatting and local-model helpers for the MarketLab pages.
// No network calls here; each surface owns its own feed state.

function finiteNumber(value) {
  if (value == null || value === '') return NaN;
  return Number(value);
}

export function fmtNum(value, digits = 2) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtPrice(value) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (Math.abs(n) >= 10) return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (Math.abs(n) >= 1) return n.toFixed(3);
  return n.toFixed(5);
}

export function fmtCompact(value) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}

export function fmtPct(value, digits = 2) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n)) return '—';
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...options });
}

export function fmtTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function relativeTime(value) {
  if (!value) return '';
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return '';
  const diff = Date.now() - ms;
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
}

export function todayIso() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function currentMonth() {
  return todayIso().slice(0, 7);
}

export function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export function downloadCsv(filename, rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value) => {
    const raw = value == null ? '' : String(value);
    return /[",\n]/.test(raw) ? `"${raw.replaceAll('"', '""')}"` : raw;
  };
  const csv = [headers.join(','), ...rows.map((row) => headers.map((key) => escape(row[key])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Portfolio math: average cost, realised and unrealised P&L from a simple
// transaction ledger. Long-only and short-aware; no margin/borrow modelling.
export function buildPortfolio(transactions, quotes = {}) {
  const bySymbol = new Map();
  for (const tx of [...transactions].sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const symbol = String(tx.symbol || '').toUpperCase();
    if (!symbol) continue;
    const qty = Number(tx.quantity) || 0;
    const price = Number(tx.price) || 0;
    const fees = Number(tx.fees) || 0;
    if (!qty) continue;
    const current = bySymbol.get(symbol) || { symbol, quantity: 0, cost: 0, realised: 0, fees: 0, first: tx.date, last: tx.date };
    const signed = tx.side === 'sell' ? -Math.abs(qty) : Math.abs(qty);
    if (signed > 0) {
      current.quantity += signed;
      current.cost += signed * price + fees;
    } else {
      const sellQty = Math.min(Math.abs(signed), Math.max(current.quantity, 0));
      if (sellQty <= 0) {
        current.last = tx.date;
        bySymbol.set(symbol, current);
        continue;
      }
      const avg = current.quantity > 0 ? current.cost / current.quantity : 0;
      current.realised += sellQty * (price - avg) - fees;
      current.quantity -= sellQty;
      current.cost = Math.max(0, current.cost - avg * sellQty);
    }
    current.fees += fees;
    current.last = tx.date;
    bySymbol.set(symbol, current);
  }
  return [...bySymbol.values()].map((position) => {
    const quote = quotes[position.symbol];
    const price = Number(quote?.price);
    const marketValue = position.quantity === 0 ? 0 : Number.isFinite(price) ? price * position.quantity : null;
    const avgPrice = position.quantity > 0 ? position.cost / position.quantity : null;
    const unrealised = marketValue != null && avgPrice != null ? marketValue - position.cost : null;
    const changePercent = Number(quote?.changePercent);
    return {
      ...position,
      avgPrice,
      price: Number.isFinite(price) ? price : null,
      changePercent: Number.isFinite(changePercent) ? changePercent : null,
      marketValue,
      unrealised,
      totalPnl: (unrealised ?? 0) + position.realised,
    };
  });
}

export function portfolioTotals(positions) {
  const totalValue = positions.reduce((sum, p) => sum + (p.marketValue || 0), 0);
  const totalCost = positions.reduce((sum, p) => sum + (p.quantity > 0 ? p.cost : 0), 0);
  const unrealised = positions.reduce((sum, p) => sum + (p.unrealised || 0), 0);
  const realised = positions.reduce((sum, p) => sum + (p.realised || 0), 0);
  return {
    totalValue,
    totalCost,
    unrealised,
    realised,
    totalPnl: unrealised + realised,
    returnPercent: totalCost > 0 ? ((unrealised + realised) / totalCost) * 100 : 0,
    positions: positions.filter((p) => p.quantity !== 0).length,
  };
}

// Black-Scholes helpers used by the options payoff chart.
export function normCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

export function blackScholes(type, spot, strike, years, rate, vol) {
  if (!(years > 0) || !(vol > 0) || !(spot > 0) || !(strike > 0)) {
    return Math.max(type === 'call' ? spot - strike : strike - spot, 0);
  }
  const d1 = (Math.log(spot / strike) + (rate + (vol * vol) / 2) * years) / (vol * Math.sqrt(years));
  const d2 = d1 - vol * Math.sqrt(years);
  if (type === 'call') return spot * normCdf(d1) - strike * Math.exp(-rate * years) * normCdf(d2);
  return strike * Math.exp(-rate * years) * normCdf(-d2) - spot * normCdf(-d1);
}

export function payoffAtExpiry(legs, spot) {
  return legs.reduce((total, leg) => {
    const qty = Number(leg.quantity) || 0;
    const strike = Number(leg.strike) || 0;
    const premium = Number(leg.premium) || 0;
    const intrinsic = leg.type === 'call' ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
    return total + (leg.side === 'sell' ? -1 : 1) * qty * (intrinsic - premium) * 100;
  }, 0);
}
