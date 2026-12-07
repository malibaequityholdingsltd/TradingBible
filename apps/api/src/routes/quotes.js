// Quotes for arbitrary symbols. Crypto pulls Binance 24h stats when reachable,
// US stocks use Finnhub when keyed, and everything else resolves through Yahoo
// (no key). A provider miss returns an explicit unavailable quote: no synthetic
// random-walk price is ever manufactured. Every quote carries its `source` and
// live/delayed flag so the UI can label it honestly.

import { avQuote, isRateLimited } from '../utils/alphaVantage.js';
import { yahooQuote } from '../utils/yahoo.js';
import { isWeekendClosed } from '../utils/marketHours.js';
import { fetchTimeout, firstUpstream } from '../utils/fetchTimeout.js';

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

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;

// Symbols Finnhub can quote on the free tier (US equities). Forex, indices and
// commodities are not in this list; they fall through to Yahoo/Alpha Vantage.
const FINNHUB_STOCKS = new Set([
	'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'V', 'WMT',
	'NFLX', 'AMD', 'INTC', 'DIS', 'ORCL', 'JNJ', 'PG', 'MA', 'HD', 'XOM',
	'BAC', 'KO', 'PEP', 'ADBE', 'CRM', 'CSCO', 'PFE', 'NKE', 'MCD', 'T',
	'VZ', 'ABBV', 'CVX', 'WFC', 'MRK', 'COST', 'TMO', 'ACN', 'DHR', 'LIN',
	'TXN', 'QCOM', 'HON', 'UPS', 'PM', 'IBM', 'GE', 'CAT', 'BA', 'GS',
	'AVGO', 'LLY', 'UNH', 'AMAT', 'MU', 'LRCX', 'KLAC', 'ADI', 'PANW',
	'NOW', 'INTU', 'AMGN', 'GILD', 'ISRG', 'SYK', 'BSX', 'SHW', 'APD',
	'NEE', 'DUK', 'AMT', 'PLD', 'EQIX', 'MDLZ', 'CL', 'BKNG', 'RCL',
	'UAL', 'DAL', 'FDX', 'UNP', 'CSX', 'MMM', 'LOW', 'TJX', 'F', 'GM',
	'MO', 'ADP', 'MSI', 'NOC', 'LMT', 'RTX', 'D', 'EXC', 'WM', 'EMR',
	'ETN', 'AFL', 'PRU',
	'XLK', 'XLF', 'XLV', 'XLE', 'XLY', 'XLI', 'XLB', 'XLU', 'XLRE', 'XLC',
	'XBI', 'XOP', 'XHB', 'XRT', 'KRE', 'SMH', 'XME', 'XAR', 'TAN', 'JETS',
]);

async function finnhubQuote(symbol) {
	if (!FINNHUB_API_KEY) return null;
	try {
		const upstream = await fetchTimeout(
			`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`,
			{ timeoutMs: 8000 },
		);
		if (!upstream.ok) return null;
		const d = await upstream.json();
		if (!d || typeof d.c !== 'number' || d.c === 0) return null;
		return {
			symbol,
			price: d.c,
			changePercent: Number((d.dp ?? 0).toFixed(2)),
			change: Number((d.d ?? 0).toFixed(2)),
			high: d.h,
			low: d.l,
			volume: 0,
			source: 'finnhub',
			live: false,
			delayed: true,
		};
	} catch {
		return null;
	}
}

// Last real print per symbol — the freeze source when a market is closed
// and every live provider fails. Bounded so memory can't grow.
const lastGood = new Map();
function remember(sym, q) {
	if (q && Number.isFinite(q.price) && q.price > 0) {
		lastGood.set(sym, { quote: { ...q }, at: Date.now() });
		if (lastGood.size > 500) {
			const first = lastGood.keys().next().value;
			lastGood.delete(first);
		}
	}
}

export default async (req, res) => {
	const raw = String(req.query.symbols || req.query.symbol || '').toUpperCase();
	// Canonicalize Binance-style names (BTCUSDT → BTCUSD, PAXGUSDT → XAUUSD).
	const rev = new Map(Object.entries(CRYPTO_MAP).map(([k, v]) => [v, k]));
	const symbols = raw
		.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 120)
		.map((s) => rev.get(s) ?? s);
	if (!symbols.length) return res.json({ quotes: [] });

	// Yahoo is the broad primary reference feed (crypto spot, forex =X,
	// metals/energy/index futures and US stocks). A keyed Finnhub query stays
	// ahead of it for stocks when configured; Binance is the live fallback for
	// crypto only. Anything unresolved is returned as unavailable — never
	// replaced by a generated price.
	const liveMap = {};
	const stockSymbols = symbols.filter((s) => !CRYPTO_MAP[s] && FINNHUB_STOCKS.has(s));
	if (stockSymbols.length) {
		const results = await Promise.all(stockSymbols.map((s) => finnhubQuote(s)));
		stockSymbols.forEach((s, i) => {
			if (results[i]) liveMap[s] = results[i];
		});
	}

	// Yahoo Finance (free, no key) for anything not already resolved live.
	const yahooPending = symbols.filter((s) => !liveMap[s]);
	if (yahooPending.length) {
		const yResults = await Promise.all(yahooPending.map((s) => yahooQuote(s).catch(() => null)));
		yahooPending.forEach((s, i) => {
			if (yResults[i]) liveMap[s] = yResults[i];
		});
	}

	// Live crypto fallback (Binance hosts rotate — api.binance.com is
	// geo-blocked in some regions, vision/us work there instead).
	// Live crypto fallback (PAXG doubles as live weekend spot gold).
	const cryptoSymbols = symbols.filter((s) => CRYPTO_MAP[s] && !liveMap[s]);
	if (cryptoSymbols.length) {
		const binList = cryptoSymbols.map((s) => CRYPTO_MAP[s]);
		const q = encodeURIComponent(JSON.stringify(binList));
		const hosts = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us'];
		const want = new Set(cryptoSymbols);
		try {
			const upstream = await firstUpstream(hosts, (host) => `${host}/api/v3/ticker/24hr?symbols=${q}`, { timeoutMs: 8000 });
			const data = await upstream.json();
			const rev = Object.fromEntries(Object.entries(CRYPTO_MAP).map(([k, v]) => [v, k]));
			for (const t of data) {
				const sym = rev[t.symbol];
				if (sym && want.has(sym)) {
					liveMap[sym] = {
						symbol: sym,
						price: Number(t.lastPrice),
						changePercent: Number(t.priceChangePercent),
						change: Number(t.priceChange),
						high: Number(t.highPrice),
						low: Number(t.lowPrice),
						volume: Number(t.quoteVolume),
						source: 'binance',
						live: true,
						delayed: false,
						asOf: Number(t.closeTime) || Date.now(),
					};
					want.delete(sym);
				}
			}
		} catch {
			// all Binance hosts failed — continue to Alpha Vantage, then
			// return an unavailable quote if nothing resolves.
		}
	}

	// Alpha Vantage as a backup source (cached 60s). Only queried for
	// symbols not already resolved above and while not rate limited, since the
	// free key is capped at 25 requests/day.
	if (!isRateLimited()) {
		const pending = symbols.filter((s) => !liveMap[s]);
		const avResults = await Promise.all(pending.map((s) => avQuote(s).catch(() => null)));
		pending.forEach((s, i) => {
			if (avResults[i]) liveMap[s] = avResults[i];
		});
	}

	for (const [sym, q] of Object.entries(liveMap)) remember(sym, q);
	const weekend = (s) => isWeekendClosed(s, CRYPTO_MAP);
	const quotes = symbols.map((s) => {
		const live = liveMap[s];
		if (live) {
			// A "live" quote for a closed market is Friday's session print —
			// label it closed so the UI badges it instead of faking ticks.
			if (weekend(s) && live.source !== 'binance') {
				return { ...live, source: 'close', closed: true, asOf: lastGood.get(s)?.at || Date.now() };
			}
			return live;
		}
		if (weekend(s)) {
			// Closed and every provider failed: freeze the last real close.
			// Never synthesize drift for a shut market (weekend PAXG drift
			// and random-walk both lie about spot). With zero history,
			// return an honest null print — the UI renders "—", not fiction.
			const g = lastGood.get(s);
			if (g) return { ...g.quote, source: 'close', closed: true, live: false, delayed: true, asOf: g.at };
			return { symbol: s, price: null, changePercent: null, change: null, high: null, low: null, volume: 0, source: 'unavailable', closed: true, live: false, delayed: true, asOf: null };
		}
		// No upstream returned a price. Keep the symbol in the response with an
		// explicit unavailable state; never invent a quote to fill the row.
		return {
			symbol: s, price: null, changePercent: null, change: null,
			high: null, low: null, volume: 0,
			source: 'unavailable', live: false, delayed: true, asOf: null,
		};
	});
	const delayed = quotes.some((q) => q.delayed !== false || q.source === 'close');
	res.json({ quotes, delayed });
};
