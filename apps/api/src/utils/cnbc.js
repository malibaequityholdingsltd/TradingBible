// CNBC public quote cache. Keyless, no account, and broad enough to cover
// US stocks/ETFs, indices, FX, crypto and the main futures contracts. Used as
// a second quote source when Yahoo is throttled or missing a symbol. The
// payload is labelled with the upstream provider and its real-time flag; we
// never silently turn a cached quote into an exchange-grade real-time feed.

import { fetchTimeout } from './fetchTimeout.js';

const UA = { 'User-Agent': 'Mozilla/5.0' };
const cache = new Map();

// CNBC uses its own symbols. Only map contracts where the underlying is the
// same instrument; spot metals are deliberately not mapped to futures.
const CNBC_MAP = {
	SPX: 'SPX', '.SPX': 'SPX', SP500: 'SPX',
	DJI: '.DJI', DJ30: '.DJI', US30: '.DJI',
	NDX: 'NDX', NAS100: 'NDX', US100: 'NDX', USTEC: 'NDX',
	RUT: 'RUT', US2000: 'RUT', VIX: 'VIX',
	COMP: '.IXIC', IXIC: '.IXIC',
	WTIUSD: '@CL.1', BRENT: '@LCO.1', NATGAS: '@NG.1', COPPER: '@HG.1',
	PLATINUM: '@PL.1', PALLADIUM: '@PA.1', WHEAT: '@W.1', CORN: '@C.1',
	SOYUSD: '@S.1', SUGARUSD: '@SB.1', COFFEEUSD: '@KC.1', COCOAUSD: '@CC.1',
	COTTONUSD: '@CT.1', GASOLINEUSD: '@RB.1', HEATOILUSD: '@HO.1',
};

export function cnbcSymbolFor(symbol) {
	if (!symbol) return null;
	const raw = String(symbol).trim().toUpperCase();
	if (!raw) return null;
	if (CNBC_MAP[raw]) return CNBC_MAP[raw];
	// Crypto and six-letter FX pairs share the same CNBC convention:
	// BTCUSD -> BTC=, EURUSD -> EUR=, USDJPY -> JPY=, EURGBP -> EURGBP=.
	if (/^[A-Z0-9]{2,12}USD$/.test(raw)) return `${raw.slice(0, -3)}=`;
	if (/^USD[A-Z]{3}$/.test(raw)) return `${raw.slice(3)}=`;
	if (/^[A-Z]{6}$/.test(raw)) return `${raw}=`;
	// US stocks, ETFs and exchange indices pass through.
	if (/^[A-Z][A-Z0-9.-]{0,9}$/.test(raw)) return raw;
	return null;
}

function text(value) {
	return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function num(value) {
	const raw = text(value).replace(/[$,%\s]/g, '');
	if (!raw || raw === '--' || raw === 'N/A' || raw === 'UNCH') return null;
	const n = Number(raw);
	return Number.isFinite(n) ? n : null;
}

function pct(value) {
	const raw = text(value);
	if (!raw || raw === 'UNCH') return 0;
	return num(raw.replace('%', ''));
}

function cached(key) {
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.value;
	cache.delete(key);
	return null;
}

function remember(key, value) {
	if (cache.size > 200) cache.clear();
	cache.set(key, { value, expires: Date.now() + 30_000 });
	return value;
}

export async function cnbcQuote(symbol) {
	const cnbcSymbol = cnbcSymbolFor(symbol);
	if (!cnbcSymbol) return null;
	const key = `cnbc:${cnbcSymbol}`;
	const hit = cached(key);
	if (hit) return hit;
	const url = `https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${encodeURIComponent(cnbcSymbol)}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1`;
	try {
		const res = await fetchTimeout(url, { timeoutMs: 9_000, headers: UA });
		if (!res.ok) return null;
		const json = await res.json();
		const q = json?.FormattedQuoteResult?.FormattedQuote?.[0];
		if (!q) return null;
		const price = num(q.last);
		if (!(price > 0)) return null;
		const previous = num(q.previous_day_closing);
		const change = num(q.change);
		const changePercent = pct(q.change_pct)
			?? (previous ? Math.round(((price - previous) / previous) * 10000) / 100 : 0);
		const quote = {
			symbol,
			price,
			changePercent,
			change: change ?? (previous ? Math.round((price - previous) * 10000) / 10000 : 0),
			high: num(q.high) ?? price,
			low: num(q.low) ?? price,
			volume: num(q.volume) ?? 0,
			source: 'cnbc',
			provider: 'CNBC',
			live: String(q.realTime).toLowerCase() === 'true',
			delayed: String(q.realTime).toLowerCase() !== 'true',
			asOf: text(q.last_timedate) || text(q.last_time) || null,
		};
		return remember(key, quote);
	} catch {
		return null;
	}
}
