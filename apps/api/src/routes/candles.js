// OHLC candle data. Crypto symbols proxy Binance klines when reachable;
// everything else resolves through Yahoo Finance OHLCV (no key), then Alpha
// Vantage (cached). If every provider misses, the endpoint returns an explicit
// empty/unavailable series — it never fabricates a random-walk chart. Every
// response carries its `source`.

import { avCandles, isRateLimited } from '../utils/alphaVantage.js';
import { yahooCandles } from '../utils/yahoo.js';
import { isWeekendClosed } from '../utils/marketHours.js';
import { firstUpstream, fetchTimeout } from '../utils/fetchTimeout.js';

const CRYPTO_MAP = {
	BTCUSD: 'BTCUSDT', ETHUSD: 'ETHUSDT', SOLUSD: 'SOLUSDT', BNBUSD: 'BNBUSDT',
	XRPUSD: 'XRPUSDT', ADAUSD: 'ADAUSDT', DOGEUSD: 'DOGEUSDT', AVAXUSD: 'AVAXUSDT',
	DOTUSD: 'DOTUSDT', LINKUSD: 'LINKUSDT', MATICUSD: 'MATICUSDT', LTCUSD: 'LTCUSDT',
	TRXUSD: 'TRXUSDT', ATOMUSD: 'ATOMUSDT', UNIUSD: 'UNIUSDT', NEARUSD: 'NEARUSDT',
	APTUSD: 'APTUSDT', FILUSD: 'FILUSDT', ICPUSD: 'ICPUSDT', ETCUSD: 'ETCUSDT',
	ARBUSD: 'ARBUSDT', OPUSD: 'OPUSDT', SUIUSD: 'SUIUSDT', SEIUSD: 'SEIUSDT',
	TIAUSD: 'TIAUSDT', ONDOUSD: 'ONDOUSDT', INJUSD: 'INJUSDT', STXUSD: 'STXUSDT',
	IMXUSD: 'IMXUSDT', HBARUSD: 'HBARUSDT', VETUSD: 'VETUSDT', ALGOUSD: 'ALGOUSDT',
	QNTUSD: 'QNTUSDT', GRTUSD: 'GRTUSDT', THETAUSD: 'THETAUSDT', EGLDUSD: 'EGLDUSDT',
	RUNEUSD: 'RUNEUSDT', KASUSD: 'KASUSDT', FETUSD: 'FETUSDT', RENDERUSD: 'RENDERUSDT',
	GALAUSD: 'GALAUSDT', SANDUSD: 'SANDUSDT', MANAUSD: 'MANAUSDT', AXSUSD: 'AXSUSDT',
	AAVEUSD: 'AAVEUSDT', MKRUSD: 'MKRUSDT', LDOUSD: 'LDOUSDT', ENAUSD: 'ENAUSDT',
	PENDLEUSD: 'PENDLEUSDT', JUPUSD: 'JUPUSDT', PYTHUSD: 'PYTHUSDT', WLDUSD: 'WLDUSDT',
	PEPEUSD: 'PEPEUSDT', SHIBUSD: 'SHIBUSDT', BONKUSD: 'BONKUSDT', WIFUSD: 'WIFUSDT',
	FLOKIUSD: 'FLOKIUSDT', JASMYUSD: 'JASMYUSDT', ORDIUSD: 'ORDIUSDT', BLURUSD: 'BLURUSDT',
	// Real live gold price via PAX Gold (1 token = 1 fine troy oz of gold).
	XAUUSD: 'PAXGUSDT',
};

// Resolve a trading symbol to a Binance kline symbol (null when not crypto).
export function binanceSymbolFor(symbol) {
	if (CRYPTO_MAP[symbol]) return CRYPTO_MAP[symbol];
	if (/^[A-Z0-9]{2,10}USDT$/.test(symbol)) return symbol;
	return null;
}

// Last real candle set per symbol+interval — the freeze source when a
// market is closed and every live provider fails. Never synthesize a
// weekend tape for a shut market.
const lastGoodCandles = new Map();
function rememberCandles(symbol, interval, candles) {
	if (Array.isArray(candles) && candles.length) {
		lastGoodCandles.set(`${symbol}|${interval}`, { candles, at: Date.now() });
		if (lastGoodCandles.size > 200) lastGoodCandles.delete(lastGoodCandles.keys().next().value);
	}
}

const VALID_INTERVALS = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M'];

export default async (req, res) => {
	const symbol = String(req.query.symbol || 'BTCUSD').toUpperCase();
	const interval = String(req.query.interval || '1h');
	let limit = parseInt(req.query.limit, 10) || 150;
	// Full-history requests use a much larger cap. Binance returns at most
	// 1000 klines per call, so the fallback below pages backwards; Yahoo can
	// return the whole requested window in one response.
	const MAX_LIMIT = 20000;
	limit = Math.min(Math.max(limit, 20), MAX_LIMIT);

	if (!VALID_INTERVALS.includes(interval)) {
		return res.status(422).json({ error: `interval must be one of ${VALID_INTERVALS.join(', ')}` });
	}

	const binanceSymbol = binanceSymbolFor(symbol);
	// Yahoo first for broad coverage (crypto spot included), Binance as the
	// crypto fallback, then Alpha Vantage. An exhausted chain returns an empty
	// unavailable series rather than a generated chart.
	const closed = isWeekendClosed(symbol, CRYPTO_MAP);
	const yahooFirst = await yahooCandles(symbol, interval, limit).catch(() => null);
	if (yahooFirst && yahooFirst.length) {
		rememberCandles(symbol, interval, yahooFirst);
		if (closed) return res.json({ symbol, interval, source: 'close', closed: true, delayed: true, candles: yahooFirst });
		return res.json({ symbol, interval, source: 'yahoo', delayed: true, candles: yahooFirst });
	}
	// Closed markets never touch weekend-drifting crypto proxies (PAXG) —
	// Friday's tape is the truth until the reopen.
	if (binanceSymbol && !closed) {
		// Mirror hosts raced in parallel (8s window) — api.binance.com is
		// geo-blocked in some regions and blackholed hosts must not stall us.
		try {
			const upstream = await firstUpstream(
				['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us'],
				(host) => `${host}/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${Math.min(limit, 1000)}`,
				{ timeoutMs: 8000 },
			);
			const mapRows = (rows) => (Array.isArray(rows) ? rows : []).map((r) => ({
				time: r[0],
				open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5],
			}));
			let candles = mapRows(await upstream.json());
			// Binance caps each response at 1000 klines. Walk backwards from
			// the oldest row until the requested history is filled.
			if (candles.length && limit > candles.length) {
				const endpoint = new URL(upstream.url);
				let cursor = candles[0].time - 1;
				let guard = 0;
				while (candles.length < limit && cursor > 0 && guard < 20) {
					guard += 1;
					const page = Math.min(1000, limit - candles.length);
					const url = new URL(endpoint.toString());
					url.searchParams.set('endTime', String(cursor));
					url.searchParams.set('limit', String(page));
					const res = await fetchTimeout(url.toString(), { timeoutMs: 8000 });
					if (!res.ok) break;
					const older = mapRows(await res.json());
					if (!older.length) break;
					candles = [...older, ...candles];
					cursor = older[0].time - 1;
				}
			}
			if (candles.length) return res.json({ symbol, interval, source: 'binance', delayed: false, candles });
		} catch {
			// all Binance hosts failed — continue to Alpha Vantage, then
			// return an honest empty series.
		}
	}

	// Alpha Vantage next (cached).
	if (!isRateLimited()) {
		try {
			const avRows = await avCandles(symbol, interval, limit);
			if (avRows && avRows.length) {
				rememberCandles(symbol, interval, avRows);
				if (closed) return res.json({ symbol, interval, source: 'close', closed: true, delayed: true, candles: avRows });
				return res.json({ symbol, interval, source: 'alphavantage', delayed: true, candles: avRows });
			}
		} catch {
			// fall through to the unavailable state
		}
	}

	if (closed) {
		const g = lastGoodCandles.get(`${symbol}|${interval}`);
		if (g) return res.json({ symbol, interval, source: 'close', closed: true, delayed: true, candles: g.candles });
		return res.json({
			symbol,
			interval,
			source: 'unavailable',
			closed: true,
			delayed: true,
			candles: [],
			error: 'No stored close is available for this symbol and interval.',
		});
	}
	return res.json({
		symbol,
		interval,
		source: 'unavailable',
		delayed: true,
		candles: [],
		error: 'No market-data provider returned candles for this symbol and interval.',
	});
};
