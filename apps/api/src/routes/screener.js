// Market screener. One endpoint, several honest feeds:
// - US stocks / ETFs: Nasdaq public screener (delayed, no key)
// - Crypto / CEX pairs: Binance 24h ticker (live, no key)
// - DEX pairs: DexScreener search across major quote assets (live, no key)
// - Bonds: a curated basket of liquid Treasury/credit ETFs via Yahoo quotes
//
// Every response says where it came from. Upstream failure returns an empty,
// labelled row set instead of inventing prices.

import { yahooQuote } from '../utils/yahoo.js';
import { fetchTimeout, firstUpstream } from '../utils/fetchTimeout.js';

const UA = {
	'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
	Accept: 'application/json, text/plain, */*',
};

const cache = new Map();
function cached(key, ttlMs) {
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.value;
	cache.delete(key);
	return null;
}
function remember(key, value, ttlMs) {
	if (cache.size > 120) cache.clear();
	cache.set(key, { value, expires: Date.now() + ttlMs });
	return value;
}

function num(value) {
	const raw = String(value ?? '').replace(/[$,%,\s]/g, '');
	if (!raw || raw === '--' || raw === 'N/A') return null;
	const n = Number(raw);
	return Number.isFinite(n) ? n : null;
}

function text(value) {
	return String(value ?? '').replace(/\s+/g, ' ').trim();
}

async function nasdaq(path) {
	const hit = cached(path, 90_000);
	if (hit) return hit;
	const res = await fetchTimeout(`https://api.nasdaq.com${path}`, {
		timeoutMs: 12_000,
		headers: UA,
	});
	if (!res.ok) throw new Error(`Nasdaq HTTP ${res.status}`);
	const json = await res.json();
	return remember(path, json, 90_000);
}

function stockRows(json) {
	const rows = json?.data?.rows;
	if (!Array.isArray(rows)) return [];
	return rows.map((r) => ({
		symbol: text(r.symbol).toUpperCase(),
		name: text(r.name),
		price: num(r.lastsale),
		changePercent: num(r.pctchange),
		change: num(r.netchange),
		volume: num(r.volume),
		marketCap: num(r.marketCap),
		sector: text(r.sector),
		industry: text(r.industry),
		country: text(r.country),
		ipoYear: text(r.ipoyear),
		market: 'stocks',
		source: 'nasdaq',
		delayed: true,
	})).filter((r) => r.symbol && r.price != null);
}

function etfRows(json) {
	const rows = json?.data?.data?.rows;
	if (!Array.isArray(rows)) return [];
	return rows.map((r) => ({
		symbol: text(r.symbol).toUpperCase(),
		name: text(r.companyName),
		price: num(r.lastSalePrice),
		changePercent: num(r.percentageChange),
		change: num(r.netChange),
		oneYearPercent: num(r.oneYearPercentage),
		market: 'etfs',
		source: 'nasdaq',
		delayed: true,
	})).filter((r) => r.symbol && r.price != null);
}

const DEX_QUERIES = ['USDC', 'USDT', 'WETH', 'WBTC', 'SOL', 'USDE', 'DAI'];

async function dexRows() {
	const settled = await Promise.allSettled(DEX_QUERIES.map((q) => fetchTimeout(
		`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`,
		{ timeoutMs: 9_000, headers: UA },
	).then((res) => (res.ok ? res.json() : null))));
	const byPair = new Map();
	for (const result of settled) {
		if (result.status !== 'fulfilled' || !result.value) continue;
		for (const p of result.value.pairs || []) {
			if (!p?.pairAddress || !p?.baseToken?.symbol) continue;
			const base = text(p.baseToken.symbol).toUpperCase();
			const quote = text(p.quoteToken?.symbol).toUpperCase();
			if (!base || !quote || base === quote) continue;
			const key = `${p.chainId}:${p.pairAddress}`;
			if (byPair.has(key)) continue;
			byPair.set(key, {
				symbol: base,
				pair: `${base}/${quote}`,
				name: text(p.baseToken.name || p.baseToken.symbol),
				chain: text(p.chainId),
				dex: text(p.dexId),
				price: num(p.priceUsd),
				changePercent: num(p.priceChange?.h24),
				volume: num(p.volume?.h24),
				liquidity: num(p.liquidity?.usd),
				marketCap: num(p.marketCap || p.fdv),
				url: text(p.url),
				market: 'dex',
				source: 'dexscreener',
				delayed: false,
			});
		}
	}
	return [...byPair.values()]
		.filter((r) => r.price != null && (r.liquidity || 0) > 0)
		.sort((a, b) => (b.liquidity || 0) - (a.liquidity || 0))
		.slice(0, 250);
}

const CRYPTO_HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us'];
const LEVERAGED = /(UP|DOWN|BULL|BEAR)USDT$/;
const STABLE = new Set(['USDCUSDT', 'FDUSDUSDT', 'TUSDUSDT', 'USDPUSDT', 'DAIUSDT', 'BUSDUSDT', 'EURUSDT']);
const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';

// CoinGecko adds market cap/rank to Binance's exchange prices, and acts as a
// complete crypto screener fallback when every Binance host is blocked. The
// free endpoint is rate-limited, so cache it for five minutes.
async function coinGeckoMarkets() {
	const hit = cached('coingecko:markets', 300_000);
	if (hit) return hit;
	const key = process.env.COINGECKO_API_KEY;
	const headers = key ? { ...UA, 'x-cg-demo-api-key': key } : UA;
	const res = await fetchTimeout(
		`${COINGECKO_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false`,
		{ timeoutMs: 12_000, headers },
	);
	if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
	const data = await res.json();
	if (!Array.isArray(data)) throw new Error('CoinGecko markets shape');
	const bySymbol = new Map();
	for (const coin of data) {
		const symbol = text(coin.symbol).toUpperCase();
		if (!symbol) continue;
		const marketCap = num(coin.market_cap);
		const previous = bySymbol.get(symbol);
		if (!previous || (marketCap || 0) > (previous.marketCap || 0)) {
			bySymbol.set(symbol, {
				symbol,
				name: text(coin.name) || symbol,
				price: num(coin.current_price),
				changePercent: num(coin.price_change_percentage_24h),
				change: num(coin.price_change_24h),
				high: num(coin.high_24h),
				low: num(coin.low_24h),
				volume: num(coin.total_volume),
				quoteVolume: num(coin.total_volume),
				marketCap,
				marketCapRank: num(coin.market_cap_rank),
			});
		}
	}
	return remember('coingecko:markets', bySymbol, 300_000);
}

async function coinGeckoRows(type) {
	const markets = await coinGeckoMarkets();
	return [...markets.values()]
		.filter((row) => row.price != null)
		.sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0))
		.slice(0, type === 'cex' ? 350 : 250)
		.map((row) => ({
			...row,
			pair: `${row.symbol}/USD`,
			market: type,
			source: 'coingecko',
			delayed: true,
		}));
}

async function cryptoRows(type = 'crypto') {
	const cacheKey = `crypto:${type}`;
	const hit = cached(cacheKey, 45_000);
	if (hit) return hit;
	let data;
	try {
		const upstream = await firstUpstream(
			CRYPTO_HOSTS,
			(host) => `${host}/api/v3/ticker/24hr`,
			{ timeoutMs: 10_000, headers: UA },
		);
		data = await upstream.json();
		if (!Array.isArray(data)) throw new Error('Binance ticker shape');
	} catch (err) {
		const fallback = await coinGeckoRows(type).catch(() => []);
		if (fallback.length) return remember(cacheKey, fallback, 120_000);
		throw err;
	}
	const markets = await coinGeckoMarkets().catch(() => new Map());
	const rows = data
		.filter((t) => String(t.symbol || '').endsWith('USDT'))
		.filter((t) => !LEVERAGED.test(t.symbol) && !STABLE.has(t.symbol))
		.map((t) => {
			const base = t.symbol.slice(0, -4);
			const cap = markets.get(base);
			return {
				symbol: base,
				pair: `${base}/USDT`,
				name: base,
				price: num(t.lastPrice),
				changePercent: num(t.priceChangePercent),
				change: num(t.priceChange),
				high: num(t.highPrice),
				low: num(t.lowPrice),
				volume: num(t.volume),
				quoteVolume: num(t.quoteVolume),
				marketCap: cap?.marketCap ?? null,
				marketCapRank: cap?.marketCapRank ?? null,
				marketCapSource: cap ? 'coingecko' : null,
				market: type,
				source: 'binance',
				delayed: false,
			};
		})
		.filter((r) => r.price != null && (r.quoteVolume || 0) > 0)
		.sort((a, b) => (b.quoteVolume || 0) - (a.quoteVolume || 0))
		.slice(0, type === 'cex' ? 350 : 250);
	if (!rows.length) {
		const fallback = await coinGeckoRows(type).catch(() => []);
		if (fallback.length) return remember(cacheKey, fallback, 120_000);
	}
	return remember(cacheKey, rows, 45_000);
}

const BOND_ETFS = [
	['SHY', 'iShares 1-3 Year Treasury Bond ETF', 'US Treasury'],
	['IEI', 'iShares 3-7 Year Treasury Bond ETF', 'US Treasury'],
	['IEF', 'iShares 7-10 Year Treasury Bond ETF', 'US Treasury'],
	['TLT', 'iShares 20+ Year Treasury Bond ETF', 'US Treasury'],
	['GOVT', 'iShares US Treasury Bond ETF', 'US Treasury'],
	['BND', 'Vanguard Total Bond Market ETF', 'Aggregate'],
	['AGG', 'iShares Core US Aggregate Bond ETF', 'Aggregate'],
	['TIP', 'iShares TIPS Bond ETF', 'Inflation-linked'],
	['LQD', 'iShares iBoxx Investment Grade Corporate Bond ETF', 'Investment grade'],
	['VCIT', 'Vanguard Intermediate-Term Corporate Bond ETF', 'Investment grade'],
	['VCSH', 'Vanguard Short-Term Corporate Bond ETF', 'Investment grade'],
	['HYG', 'iShares iBoxx High Yield Corporate Bond ETF', 'High yield'],
	['JNK', 'SPDR Bloomberg High Yield Bond ETF', 'High yield'],
	['USHY', 'iShares Broad USD High Yield Corporate Bond ETF', 'High yield'],
	['EMB', 'iShares J.P. Morgan USD Emerging Markets Bond ETF', 'Emerging markets'],
	['MUB', 'iShares National Muni Bond ETF', 'Municipal'],
	['IGIB', 'iShares 5-10 Year Investment Grade Corporate Bond ETF', 'Investment grade'],
];

async function bondRows() {
	const results = await Promise.allSettled(BOND_ETFS.map(([symbol]) => yahooQuote(symbol)));
	return BOND_ETFS.map(([symbol, name, group], index) => {
		const q = results[index].status === 'fulfilled' ? results[index].value : null;
		return {
			symbol,
			name,
			group,
			price: q?.price ?? null,
			changePercent: q?.changePercent ?? null,
			change: q?.change ?? null,
			high: q?.high ?? null,
			low: q?.low ?? null,
			volume: q?.volume ?? null,
			market: 'bonds',
			source: q?.source || 'unavailable',
			delayed: false,
		};
	}).filter((r) => r.price != null);
}

export default async (req, res) => {
	const type = String(req.query.type || 'stocks').toLowerCase();
	try {
		if (type === 'stocks') {
			const json = await nasdaq('/api/screener/stocks?tableonly=true&limit=5000&offset=0&download=true');
			return res.json({
				available: true,
				type,
				source: 'nasdaq',
				delayed: true,
				asOf: text(json?.data?.asOf) || null,
				rows: stockRows(json).slice(0, 3000),
			});
		}
		if (type === 'etfs') {
			const json = await nasdaq('/api/screener/etf?tableonly=true&limit=3000&offset=0&download=true');
			return res.json({
				available: true,
				type,
				source: 'nasdaq',
				delayed: true,
				asOf: text(json?.data?.dataAsOf) || null,
				rows: etfRows(json).slice(0, 2500),
			});
		}
		if (type === 'crypto' || type === 'cex') {
			const rows = await cryptoRows(type);
			const sources = [...new Set(rows.map((row) => row.source).filter(Boolean))];
			return res.json({
				available: rows.length > 0,
				type,
				source: sources[0] || 'unavailable',
				sources,
				delayed: rows.some((row) => row.delayed),
				rows,
			});
		}
		if (type === 'dex') {
			const rows = await dexRows();
			return res.json({
				available: rows.length > 0,
				type,
				source: 'dexscreener',
				delayed: false,
				reason: rows.length ? undefined : 'DEX search returned no priced pairs.',
				rows,
			});
		}
		if (type === 'bonds') {
			const rows = await bondRows();
			return res.json({
				available: rows.length > 0,
				type,
				source: 'yahoo',
				delayed: false,
				rows,
			});
		}
		return res.status(422).json({ error: 'type must be stocks, etfs, crypto, cex, dex or bonds' });
	} catch (err) {
		return res.json({
			available: false,
			type,
			source: type === 'crypto' || type === 'cex' ? 'binance' : type === 'dex' ? 'dexscreener' : type === 'bonds' ? 'yahoo' : 'nasdaq',
			delayed: type === 'stocks' || type === 'etfs',
			reason: String(err?.message || 'Provider unavailable'),
			rows: [],
		});
	}
};
