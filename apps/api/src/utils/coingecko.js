// CoinGecko aggregate market fallback. Keyless, two requests cover the top
// 500 assets with price, volume and real 1h/24h/7d/30d/1y changes. It is an
// aggregated index, not an exchange feed, so callers label it delayed.
import { fetchTimeout } from './fetchTimeout.js';

const pageUrl = (page) => 'https://api.coingecko.com/api/v3/coins/markets'
	+ `?vs_currency=usd&order=market_cap_desc&per_page=250&page=${page}`
	+ '&sparkline=false&price_change_percentage=1h,24h,7d,30d,1y';

const CACHE_TTL = 45_000;
let cache = { ts: 0, coins: [] };
let failureUntil = 0;
let inFlight = null;

async function fetchPage(page) {
	try {
		const res = await fetchTimeout(pageUrl(page), {
			timeoutMs: 6000,
			headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
		});
		if (!res.ok) throw new Error(`http ${res.status}`);
		const data = await res.json();
		return Array.isArray(data) ? data : [];
	} catch {
		return [];
	}
}

export async function coinGeckoMarkets() {
	if (Date.now() < failureUntil) return cache.coins;
	if (cache.coins.length && Date.now() - cache.ts < CACHE_TTL) return cache.coins;
	if (inFlight) return inFlight;
	inFlight = (async () => {
		try {
			const pages = await Promise.all([fetchPage(1), fetchPage(2)]);
			const data = pages.flat();
			if (!data.length) throw new Error('empty');
			cache = { ts: Date.now(), coins: data };
			return data;
		} catch {
			failureUntil = Date.now() + 15_000;
			return cache.coins;
		} finally {
			inFlight = null;
		}
	})();
	return inFlight;
}
