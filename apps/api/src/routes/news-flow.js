// Cross-market headline flow from Yahoo Finance RSS plus Nasdaq's public
// category RSS. Both are keyless. Items are deduplicated, sorted by publish
// time and tagged with the feed that produced them. No generated headlines.

import { yahooSymbolFor } from '../utils/yahoo.js';
import { fetchTimeout } from '../utils/fetchTimeout.js';
import logger from '../utils/logger.js';

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; TradingBible/1.0)' };
const cache = new Map();

const CATEGORIES = {
	markets: ['SPX', 'DJI', 'QQQ', 'IWM', 'TLT', 'DXY'],
	tech: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA'],
	crypto: ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD'],
	commodities: ['XAUUSD', 'WTIUSD', 'BRENT', 'NATGAS', 'COPPER'],
	forex: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'],
	rates: ['TLT', 'IEF', 'SHY', 'TIP'],
};

const NASDAQ_CATEGORIES = {
	markets: 'Markets',
	tech: 'Technology',
	crypto: 'Crypto',
	commodities: 'Commodities',
	forex: 'Markets',
	rates: 'Economy',
};

function parseItems(xml, symbol, limit = 12, defaultSource = 'Yahoo Finance') {
	const items = [];
	const blocks = String(xml || '').split('<item>').slice(1);
	for (const block of blocks) {
		if (items.length >= limit) break;
		const pick = (tag) => {
			const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
			if (!match) return '';
			return match[1]
				.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim();
		};
		const title = pick('title');
		const link = pick('link');
		if (!title || !link) continue;
		const pubDate = pick('pubDate');
		const published = Date.parse(pubDate);
		items.push({
			id: `${symbol}:${link}`,
			symbol,
			title,
			link,
			source: pick('source') || defaultSource,
			publishedAt: Number.isNaN(published) ? null : new Date(published).toISOString(),
			pubDate,
		});
	}
	return items;
}

async function feedFor(symbol) {
	const key = `news:${symbol}`;
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.items;
	const ySym = yahooSymbolFor(symbol);
	if (!ySym) return [];
	const res = await fetchTimeout(
		`https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(ySym)}&region=US&lang=en-US`,
		{ timeoutMs: 9000, headers: UA },
	);
	if (!res.ok) throw new Error(`Yahoo RSS ${res.status}`);
	const items = parseItems(await res.text(), symbol);
	if (cache.size > 120) cache.clear();
	cache.set(key, { items, expires: Date.now() + 5 * 60_000 });
	return items;
}

async function nasdaqFeedFor(category) {
	const nasdaqCategory = NASDAQ_CATEGORIES[category];
	if (!nasdaqCategory) return [];
	const key = `nasdaq-news:${nasdaqCategory}`;
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.items;
	const res = await fetchTimeout(
		`https://www.nasdaq.com/feed/rssoutbound?category=${encodeURIComponent(nasdaqCategory)}`,
		{ timeoutMs: 9_000, headers: UA },
	);
	if (!res.ok) throw new Error(`Nasdaq RSS ${res.status}`);
	const items = parseItems(await res.text(), 'NASDAQ', 20, 'Nasdaq');
	if (cache.size > 120) cache.clear();
	cache.set(key, { items, expires: Date.now() + 5 * 60_000 });
	return items;
}

export default async (req, res) => {
	const category = String(req.query.category || 'markets').toLowerCase();
	const requested = String(req.query.symbols || '')
		.split(',')
		.map((s) => s.trim().toUpperCase())
		.filter(Boolean)
		.slice(0, 12);
	const symbols = requested.length ? requested : (CATEGORIES[category] || CATEGORIES.markets);
	try {
		const [settled, nasdaqItems] = await Promise.all([
			Promise.allSettled(symbols.map((symbol) => feedFor(symbol))),
			nasdaqFeedFor(category).catch(() => []),
		]);
		const byId = new Map();
		for (const result of settled) {
			if (result.status !== 'fulfilled') continue;
			for (const item of result.value) byId.set(item.link || item.id, item);
		}
		for (const item of nasdaqItems) byId.set(item.link || item.id, item);
		const items = [...byId.values()]
			.sort((a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0))
			.slice(0, 80);
		const sources = [...new Set(items.map((item) => item.source).filter(Boolean))];
		return res.json({
			available: items.length > 0,
			category,
			symbols,
			source: sources.join('+') || 'unavailable',
			sources,
			delayed: true,
			items,
		});
	} catch (err) {
		logger.warn('news flow failed', String(err?.message || err));
		return res.json({
			available: false,
			category,
			symbols,
			source: 'yahoo',
			delayed: true,
			reason: 'Could not reach the news feed.',
			items: [],
		});
	}
};
