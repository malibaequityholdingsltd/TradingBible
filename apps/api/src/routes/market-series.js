// Series endpoints: /intraday, /daily, /weekly, /monthly.
// Yahoo first for every symbol, Binance as the crypto fallback, then Alpha
// Vantage. An exhausted chain stays empty and says so; no synthetic series is
// generated.
import { avCandles, isRateLimited } from '../utils/alphaVantage.js';
import { yahooCandles } from '../utils/yahoo.js';
import { binanceSymbolFor } from './candles.js';
import { isWeekendClosed } from '../utils/marketHours.js';
import { firstUpstream } from '../utils/fetchTimeout.js';

const lastGoodSeries = new Map();

function makeHandler(defaultInterval) {
	return async (req, res) => {
		const symbol = String(req.query.symbol || 'BTCUSD').toUpperCase();
		const interval = String(req.query.interval || defaultInterval);
		let limit = parseInt(req.query.limit, 10) || 150;
		limit = Math.min(Math.max(limit, 20), 500);

		const bSym = binanceSymbolFor(symbol);
		const closed = !bSym && isWeekendClosed(symbol);
		try {
			const yahoo = await yahooCandles(symbol, interval, limit).catch(() => null);
			if (yahoo && yahoo.length) {
				lastGoodSeries.set(`${symbol}|${interval}`, yahoo);
				if (closed) return res.json({ symbol, interval, source: 'close', closed: true, delayed: true, candles: yahoo });
				return res.json({ symbol, interval, source: 'yahoo', delayed: true, candles: yahoo });
			}
		} catch {
			// fall through to Binance / Alpha Vantage
		}

		const bSymbol = binanceSymbolFor(symbol);
		if (bSymbol && !closed) {
			try {
				const upstream = await firstUpstream(
					['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us'],
					(host) => `${host}/api/v3/klines?symbol=${bSymbol}&interval=${interval}&limit=${limit}`,
					{ timeoutMs: 6000 },
				);
				const rows = await upstream.json();
				const candles = (Array.isArray(rows) ? rows : []).map((r) => ({
					time: r[0],
					open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5],
				}));
				if (candles.length) {
					return res.json({ symbol, interval, source: 'binance', delayed: false, candles });
				}
			} catch {
				// fall through to Alpha Vantage
			}
		}

		if (!isRateLimited()) {
			try {
				const candles = await avCandles(symbol, interval, limit);
				if (candles && candles.length) {
					return res.json({ symbol, interval, source: 'alphavantage', delayed: true, candles });
				}
			} catch {
				// fall through to unavailable
			}
		}

		if (closed) {
			const g = lastGoodSeries.get(`${symbol}|${interval}`);
			if (g) return res.json({ symbol, interval, source: 'close', closed: true, delayed: true, candles: g });
			return res.json({
				symbol,
				interval,
				source: 'unavailable',
				closed: true,
				delayed: true,
				candles: [],
				error: 'No stored close is available for this series.',
			});
		}
		return res.json({
			symbol,
			interval,
			source: 'unavailable',
			delayed: true,
			candles: [],
			error: 'No market-data provider returned candles for this series.',
		});
	};
}

export const intraday = makeHandler('5m');
export const daily = makeHandler('1d');
export const weekly = makeHandler('1w');
export const monthly = makeHandler('1M');