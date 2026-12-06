// Options chain from Nasdaq's public delayed option-chain endpoint.
// Adds mid price, days to expiry, implied volatility and Black-Scholes Greeks
// so the strategy lab can work from a real chain rather than placeholder rows.
// The feed is delayed and labelled as such in every response.

import { fetchTimeout } from '../utils/fetchTimeout.js';

const UA = {
	'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
	Accept: 'application/json, text/plain, */*',
};
const RISK_FREE = 0.04;
const cache = new Map();

function cached(key, ttlMs) {
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.value;
	cache.delete(key);
	return null;
}
function remember(key, value, ttlMs) {
	if (cache.size > 80) cache.clear();
	cache.set(key, { value, expires: Date.now() + ttlMs });
	return value;
}
function text(v) { return String(v ?? '').replace(/\s+/g, ' ').trim(); }
function num(v) {
	const raw = text(v).replace(/[$,%,\s]/g, '');
	if (!raw || raw === '--' || raw === 'N/A') return null;
	const n = Number(raw);
	return Number.isFinite(n) ? n : null;
}

function normCdf(x) {
	const t = 1 / (1 + 0.2316419 * Math.abs(x));
	const d = 0.3989423 * Math.exp((-x * x) / 2);
	const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
	return x > 0 ? 1 - p : p;
}

function bsPrice(type, S, K, T, r, sigma) {
	if (T <= 0 || sigma <= 0 || S <= 0 || K <= 0) return Math.max(type === 'call' ? S - K : K - S, 0);
	const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
	const d2 = d1 - sigma * Math.sqrt(T);
	if (type === 'call') return S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
	return K * Math.exp(-r * T) * normCdf(-d2) - S * normCdf(-d1);
}

function bsGreeks(type, S, K, T, r, sigma) {
	if (T <= 0 || sigma <= 0 || S <= 0 || K <= 0) return { delta: null, gamma: null, theta: null, vega: null };
	const sqrtT = Math.sqrt(T);
	const d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / (sigma * sqrtT);
	const d2 = d1 - sigma * sqrtT;
	const pdf = Math.exp((-d1 * d1) / 2) / Math.sqrt(2 * Math.PI);
	const delta = type === 'call' ? normCdf(d1) : normCdf(d1) - 1;
	const gamma = pdf / (S * sigma * sqrtT);
	const vega = (S * pdf * sqrtT) / 100;
	const theta = type === 'call'
		? (-(S * pdf * sigma) / (2 * sqrtT) - r * K * Math.exp(-r * T) * normCdf(d2)) / 365
		: (-(S * pdf * sigma) / (2 * sqrtT) + r * K * Math.exp(-r * T) * normCdf(-d2)) / 365;
	return {
		delta: round(delta, 4),
		gamma: round(gamma, 5),
		theta: round(theta, 4),
		vega: round(vega, 4),
	};
}

function impliedVol(type, price, S, K, T, r) {
	if (!(price > 0) || !(S > 0) || !(K > 0) || !(T > 0)) return null;
	const intrinsic = type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
	if (price < intrinsic * 0.98) return null;
	let low = 0.0001;
	let high = 5;
	for (let i = 0; i < 80; i += 1) {
		const mid = (low + high) / 2;
		const value = bsPrice(type, S, K, T, r, mid);
		if (value > price) high = mid;
		else low = mid;
	}
	const iv = (low + high) / 2;
	return Number.isFinite(iv) ? round(iv, 4) : null;
}
function round(v, digits = 2) {
	const p = 10 ** digits;
	return Math.round(v * p) / p;
}
function parseExpiry(label) {
	const ms = Date.parse(label);
	if (Number.isNaN(ms)) return null;
	return new Date(ms);
}
function daysTo(date) {
	if (!date) return null;
	return Math.max(0, Math.ceil((date.getTime() - Date.now()) / 86400000));
}

function emptySide() {
	return { last: null, change: null, bid: null, ask: null, volume: null, openInterest: null, mid: null, iv: null, greeks: null };
}

function side(raw, prefix) {
	return {
		last: num(raw[`${prefix}_Last`]),
		change: num(raw[`${prefix}_Change`]),
		bid: num(raw[`${prefix}_Bid`]),
		ask: num(raw[`${prefix}_Ask`]),
		volume: num(raw[`${prefix}_Volume`]),
		openInterest: num(raw[`${prefix}_Openinterest`]),
	};
}

function withAnalytics(s, type, strike, underlying, T) {
	const mid = s.bid != null && s.ask != null && s.ask >= s.bid ? round((s.bid + s.ask) / 2, 4) : s.last;
	const iv = mid != null ? impliedVol(type, mid, underlying, strike, T, RISK_FREE) : null;
	return {
		...s,
		mid,
		iv,
		greeks: iv != null ? bsGreeks(type, underlying, strike, T, RISK_FREE, iv) : null,
	};
}

// Yahoo's public option chain is the second keyless source. It needs a
// short-lived cookie + crumb, then one request per expiration date. We fetch
// the nearest eight expiries so a Nasdaq outage still leaves a usable chain
// rather than an empty strategy lab. IV is Yahoo's when present; otherwise we
// solve it from the mid with the same Black-Scholes model used above.
let yahooAuth = null;

async function getYahooAuth(force = false) {
	if (!force && yahooAuth && yahooAuth.expires > Date.now()) return yahooAuth;
	const cookieRes = await fetchTimeout('https://fc.yahoo.com', {
		timeoutMs: 8_000,
		headers: { ...UA, Accept: 'text/html' },
		redirect: 'follow',
	});
	const rawCookies = typeof cookieRes.headers.getSetCookie === 'function'
		? cookieRes.headers.getSetCookie()
		: (cookieRes.headers.get('set-cookie') ? [cookieRes.headers.get('set-cookie')] : []);
	const cookie = rawCookies
		.map((line) => String(line || '').split(';')[0].trim())
		.filter(Boolean)
		.join('; ');
	if (!cookie) throw new Error('Yahoo cookie unavailable');
	const crumbRes = await fetchTimeout('https://query1.finance.yahoo.com/v1/test/getcrumb', {
		timeoutMs: 8_000,
		headers: { ...UA, Cookie: cookie, Accept: 'text/plain' },
	});
	if (!crumbRes.ok) throw new Error(`Yahoo crumb HTTP ${crumbRes.status}`);
	const crumb = text(await crumbRes.text());
	if (!crumb) throw new Error('Yahoo crumb unavailable');
	yahooAuth = { cookie, crumb, expires: Date.now() + 30 * 60_000 };
	return yahooAuth;
}

async function yahooOptionRequest(symbol, date, auth) {
	const params = new URLSearchParams({ crumb: auth.crumb });
	if (date) params.set('date', String(date));
	const res = await fetchTimeout(
		`https://query1.finance.yahoo.com/v7/finance/options/${encodeURIComponent(symbol)}?${params.toString()}`,
		{ timeoutMs: 10_000, headers: { ...UA, Cookie: auth.cookie, Accept: 'application/json' } },
	);
	if (!res.ok) throw new Error(`Yahoo options HTTP ${res.status}`);
	const json = await res.json();
	const result = json?.optionChain?.result?.[0];
	if (!result) throw new Error('Yahoo options shape');
	return result;
}

function expiryLabel(ms) {
	return new Intl.DateTimeFormat('en-US', {
		month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
	}).format(new Date(ms * 1000));
}

function yahooSide(raw, type, strike, underlying, T) {
	const source = raw || {};
	const bid = num(source.bid);
	const ask = num(source.ask);
	const last = num(source.lastPrice);
	const mid = bid != null && ask != null && ask >= bid ? round((bid + ask) / 2, 4) : last;
	const quotedIv = num(source.impliedVolatility);
	const iv = quotedIv != null && quotedIv > 0 && quotedIv <= 10
		? round(quotedIv, 4)
		: (mid != null ? impliedVol(type, mid, underlying, strike, T, RISK_FREE) : null);
	return {
		last,
		change: num(source.change),
		bid,
		ask,
		volume: num(source.volume),
		openInterest: num(source.openInterest),
		mid,
		iv,
		greeks: iv != null ? bsGreeks(type, underlying, strike, T, RISK_FREE, iv) : null,
	};
}

export async function fetchYahooChain(symbol) {
	let auth = await getYahooAuth();
	let first;
	try {
		first = await yahooOptionRequest(symbol, null, auth);
	} catch {
		auth = await getYahooAuth(true);
		first = await yahooOptionRequest(symbol, null, auth);
	}
	const quote = first.quote || {};
	const underlying = num(quote.regularMarketPrice) ?? num(quote.postMarketPrice);
	const dates = Array.isArray(first.expirationDates) ? first.expirationDates.slice(0, 8) : [];
	const nearest = Array.isArray(first.options) ? first.options[0] : null;
	const expiryResults = [];
	if (nearest) expiryResults.push(nearest);
	const nearestDate = nearest?.expirationDate;
	const remaining = dates.filter((date) => date !== nearestDate).slice(0, 7);
	const settled = await Promise.allSettled(remaining.map((date) => yahooOptionRequest(symbol, date, auth)));
	for (const result of settled) {
		if (result.status === 'fulfilled' && Array.isArray(result.value?.options) && result.value.options[0]) {
			expiryResults.push(result.value.options[0]);
		}
	}
	if (!expiryResults.length) throw new Error('Yahoo returned no expiries');

	const rows = [];
	for (const expiry of expiryResults) {
		const ms = Number(expiry?.expirationDate);
		if (!Number.isFinite(ms)) continue;
		const date = new Date(ms * 1000);
		const days = daysTo(date);
		const T = days == null ? 0 : days / 365;
		const label = expiryLabel(ms);
		const iso = date.toISOString().slice(0, 10);
		const byStrike = new Map();
		for (const call of Array.isArray(expiry.calls) ? expiry.calls : []) {
			const strike = num(call.strike);
			if (strike == null) continue;
			const row = byStrike.get(strike) || {};
			row.call = call;
			byStrike.set(strike, row);
		}
		for (const put of Array.isArray(expiry.puts) ? expiry.puts : []) {
			const strike = num(put.strike);
			if (strike == null) continue;
			const row = byStrike.get(strike) || {};
			row.put = put;
			byStrike.set(strike, row);
		}
		for (const [strike, sides] of [...byStrike.entries()].sort((a, b) => a[0] - b[0])) {
			rows.push({
				expiry: label,
				expiryIso: iso,
				days,
				strike,
				call: yahooSide(sides.call, 'call', strike, underlying || 0, T),
				put: yahooSide(sides.put, 'put', strike, underlying || 0, T),
			});
		}
	}
	if (!rows.length) throw new Error('Yahoo returned no option rows');
	const expirations = [...new Map(rows.map((row) => [row.expiryIso, {
		label: row.expiry,
		iso: row.expiryIso,
		days: row.days,
	}])).values()].sort((a, b) => String(a.iso).localeCompare(String(b.iso)));
	const quoteTime = Number(quote.regularMarketTime);
	return {
		available: true,
		symbol,
		underlyingPrice: underlying,
		lastTrade: Number.isFinite(quoteTime) ? new Date(quoteTime * 1000).toISOString() : null,
		source: 'yahoo-options',
		delayed: true,
		fallbackFrom: 'nasdaq',
		note: 'Nasdaq chain unavailable; using Yahoo Finance delayed options.',
		riskFree: RISK_FREE,
		asOf: new Date().toISOString(),
		expirations,
		rows: rows.slice(0, 5000),
	};
}

export default async (req, res) => {
	const symbol = String(req.query.symbol || 'AAPL').toUpperCase().replace(/[^A-Z0-9.-]/g, '').slice(0, 12);
	if (!symbol) return res.status(422).json({ error: 'symbol required' });
	const key = `options:${symbol}`;
	const hit = cached(key, 90_000);
	if (hit) return res.json(hit);

	try {
		const upstream = await fetchTimeout(
			`https://api.nasdaq.com/api/quote/${encodeURIComponent(symbol)}/option-chain?assetclass=stocks&limit=10000`,
			{ timeoutMs: 15_000, headers: UA },
		);
		if (!upstream.ok) throw new Error(`Nasdaq HTTP ${upstream.status}`);
		const json = await upstream.json();
		const rawRows = json?.data?.table?.rows;
		if (!Array.isArray(rawRows)) throw new Error('Nasdaq option-chain shape');
		const lastTrade = text(json?.data?.lastTrade);
		const priceMatch = lastTrade.match(/\$([\d,.]+)/);
		const underlying = priceMatch ? num(priceMatch[1]) : null;
		let expiry = '';
		const rows = [];
		for (const raw of rawRows) {
			if (raw?.expirygroup) { expiry = text(raw.expirygroup); continue; }
			if (!raw || raw.strike == null || !expiry) continue;
			const strike = num(raw.strike);
			const expiryDate = parseExpiry(expiry);
			const days = daysTo(expiryDate);
			const T = days == null ? null : days / 365;
			if (strike == null || !Number.isFinite(strike)) continue;
			const call = withAnalytics(side(raw, 'c'), 'call', strike, underlying || 0, T || 0);
			const put = withAnalytics(side(raw, 'p'), 'put', strike, underlying || 0, T || 0);
			rows.push({
				expiry,
				expiryIso: expiryDate ? expiryDate.toISOString().slice(0, 10) : null,
				days,
				strike,
				call,
				put,
			});
		}
		if (!rows.length) throw new Error('Nasdaq returned no option rows');
		const expirations = [...new Map(rows.map((r) => [r.expiry, {
			label: r.expiry,
			iso: r.expiryIso,
			days: r.days,
		}])).values()].filter((e) => e.label);
		const payload = {
			available: true,
			symbol,
			underlyingPrice: underlying,
			lastTrade,
			source: 'nasdaq',
			delayed: true,
			riskFree: RISK_FREE,
			asOf: new Date().toISOString(),
			expirations,
			rows: rows.slice(0, 5000),
		};
		return res.json(remember(key, payload, 90_000));
	} catch (err) {
		const nasdaqReason = String(err?.message || 'Nasdaq unavailable');
		try {
			const fallback = await fetchYahooChain(symbol);
			return res.json(remember(key, fallback, 90_000));
		} catch (fallbackErr) {
			return res.json({
				available: false,
				symbol,
				source: 'unavailable',
				delayed: true,
				sourcesTried: ['nasdaq', 'yahoo-options'],
				reason: `Nasdaq: ${nasdaqReason}. Yahoo: ${String(fallbackErr?.message || 'unavailable')}.`,
				expirations: [],
				rows: [],
			});
		}
	}
};
