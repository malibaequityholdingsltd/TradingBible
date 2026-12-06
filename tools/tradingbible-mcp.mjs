#!/usr/bin/env node
// TradingBible MCP server (stdio).
//
// Exposes the public MarketLab read-only endpoints as MCP tools. It is a thin
// JSON-RPC bridge: no models, no write access, no credentials. Configure the
// API base with TRADINGBIBLE_API_BASE (defaults to production).
//
// Usage:
//   node tools/tradingbible-mcp.mjs
//
// MCP config:
//   {"mcpServers":{"tradingbible":{"command":"node","args":["/path/to/tools/tradingbible-mcp.mjs"]}}}

const API_BASE = (process.env.TRADINGBIBLE_API_BASE || 'https://tradingbible.app/hcgi/api').replace(/\/+$/, '');
const PROTOCOL_VERSION = '2024-11-05';
const SERVER_INFO = { name: 'tradingbible-marketlab', version: '1.0.0' };

const TOOLS = [
  {
    name: 'get_quote',
    description: 'Get the latest reference quote for one or more symbols (comma-separated). Crypto resolves through Binance, other symbols through Yahoo.',
    inputSchema: {
      type: 'object',
      properties: { symbols: { type: 'string', description: 'Comma-separated symbols, e.g. AAPL,BTCUSD,EURUSD' } },
      required: ['symbols'],
    },
  },
  {
    name: 'get_candles',
    description: 'Get OHLCV candles for a symbol and interval.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string' },
        interval: { type: 'string', enum: ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M'], default: '1h' },
        limit: { type: 'number', default: 150 },
      },
      required: ['symbol'],
    },
  },
  {
    name: 'screen_market',
    description: 'Screen stocks, ETFs, crypto, CEX pairs, DEX pairs or bond ETFs. Returns a bounded slice of provider rows plus source/delay labels.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['stocks', 'etfs', 'crypto', 'cex', 'dex', 'bonds'], default: 'stocks' },
        limit: { type: 'number', default: 50, description: 'Rows to return (1-500)' },
      },
    },
  },
  {
    name: 'get_news',
    description: 'Get deduplicated market headlines for a category or custom symbol list.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['markets', 'tech', 'crypto', 'commodities', 'forex', 'rates'], default: 'markets' },
        symbols: { type: 'string', description: 'Optional comma-separated override' },
      },
    },
  },
  {
    name: 'get_calendar',
    description: 'Get the economic calendar, or an earnings/dividends/IPO calendar from Nasdaq.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['economic', 'earnings', 'dividends', 'ipos'], default: 'economic' },
        date: { type: 'string', description: 'YYYY-MM-DD for earnings/dividends' },
        month: { type: 'string', description: 'YYYY-MM for IPOs' },
      },
    },
  },
  {
    name: 'get_yield_curve',
    description: 'Get the latest US Treasury par yield curve, recent spread history and 2s10s / 3m10y spreads.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_options',
    description: 'Get a delayed US options chain with mid, implied volatility and Black-Scholes Greeks.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', default: 'AAPL' },
        limit: { type: 'number', default: 80, description: 'Rows to return (1-500)' },
      },
      required: ['symbol'],
    },
  },
  {
    name: 'get_macro',
    description: 'Get annual World Bank macro observations for major economies: growth, inflation, unemployment, debt, GDP per capita and population.',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function callApi(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'User-Agent': 'TradingBible-MCP/1.0', Accept: 'application/json' },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 20000) }; }
  return { status: res.status, ok: res.ok, body };
}

async function callTool(name, args = {}) {
  if (name === 'get_quote') {
    const symbols = String(args.symbols || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean).join(',');
    if (!symbols) throw new Error('symbols is required');
    return callApi(`/quotes?symbols=${encodeURIComponent(symbols)}`);
  }
  if (name === 'get_candles') {
    if (!args.symbol) throw new Error('symbol is required');
    const interval = args.interval || '1h';
    const limit = Math.min(Math.max(Number(args.limit) || 150, 20), 2000);
    return callApi(`/candles?symbol=${encodeURIComponent(String(args.symbol).toUpperCase())}&interval=${encodeURIComponent(interval)}&limit=${limit}`);
  }
  if (name === 'screen_market') {
    const limit = Math.min(Math.max(Number(args.limit) || 50, 1), 500);
    const result = await callApi(`/screener?type=${encodeURIComponent(args.type || 'stocks')}`);
    if (Array.isArray(result.body?.rows)) {
      const total = result.body.rows.length;
      result.body = { ...result.body, rows: result.body.rows.slice(0, limit), returned: Math.min(limit, total), total };
    }
    return result;
  }
  if (name === 'get_news') {
    const custom = args.symbols ? `&symbols=${encodeURIComponent(args.symbols)}` : '';
    return callApi(`/news-flow?category=${encodeURIComponent(args.category || 'markets')}${custom}`);
  }
  if (name === 'get_calendar') {
    const type = args.type || 'economic';
    if (type === 'economic') return callApi('/economic-calendar');
    if (type === 'ipos') {
      const month = /^\d{4}-\d{2}$/.test(String(args.month || '')) ? args.month : new Date().toISOString().slice(0, 7);
      return callApi(`/market-calendar?type=ipos&month=${encodeURIComponent(month)}`);
    }
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || '')) ? args.date : new Date().toISOString().slice(0, 10);
    return callApi(`/market-calendar?type=${encodeURIComponent(type)}&date=${encodeURIComponent(date)}`);
  }
  if (name === 'get_yield_curve') return callApi('/yield-curve');
  if (name === 'get_options') {
    const limit = Math.min(Math.max(Number(args.limit) || 80, 1), 500);
    const result = await callApi(`/options?symbol=${encodeURIComponent(String(args.symbol || 'AAPL').toUpperCase())}`);
    if (Array.isArray(result.body?.rows)) {
      const total = result.body.rows.length;
      result.body = { ...result.body, rows: result.body.rows.slice(0, limit), returned: Math.min(limit, total), total };
    }
    return result;
  }
  if (name === 'get_macro') return callApi('/macro-map');
  throw new Error(`Unknown tool: ${name}`);
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function sendResult(id, result) {
  send({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

async function handle(message) {
  if (!message || message.jsonrpc !== '2.0') return;
  const { id, method, params } = message;
  if (method === 'initialize') {
    return sendResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
    });
  }
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return undefined;
  if (method === 'ping') return sendResult(id, {});
  if (method === 'tools/list') return sendResult(id, { tools: TOOLS });
  if (method === 'tools/call') {
    try {
      const result = await callTool(params?.name, params?.arguments || {});
      return sendResult(id, {
        content: [{ type: 'text', text: JSON.stringify(result.body, null, 2) }],
        isError: !result.ok,
      });
    } catch (err) {
      return sendResult(id, {
        content: [{ type: 'text', text: String(err?.message || err) }],
        isError: true,
      });
    }
  }
  if (id != null) sendError(id, -32601, `Method not found: ${method}`);
  return undefined;
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (!line) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      sendError(null, -32700, 'Parse error');
      continue;
    }
    handle(message).catch((err) => {
      if (message?.id != null) sendError(message.id, -32603, String(err?.message || err));
    });
  }
});

process.stdin.on('end', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
