// Earnings, dividends and IPO calendars from Nasdaq's public calendar APIs.
// No key, no scraping of private data. The UI labels the feed as delayed.
// Economic events stay on /economic-calendar (Forex Factory weekly feed).

import { fetchTimeout } from '../utils/fetchTimeout.js';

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
	if (cache.size > 100) cache.clear();
	cache.set(key, { value, expires: Date.now() + ttlMs });
	return value;
}

function text(v) { return String(v ?? '').replace(/\s+/g, ' ').trim(); }
function num(v) {
	const raw = String(v ?? '').replace(/[$,%,\s]/g, '');
	if (!raw || raw === '--' || raw === 'N/A') return null;
	const n = Number(raw);
	return Number.isFinite(n) ? n : null;
}
function isoDate(value) {
	const raw = text(value);
	if (!raw) return null;
	const parsed = Date.parse(raw);
	return Number.isNaN(parsed) ? raw : new Date(parsed).toISOString().slice(0, 10);
}

const EARNINGS_TIME = {
	'time-pre-market': 'Pre-market',
	'time-after-hours': 'After hours',
	'time-not-supplied': 'Not supplied',
};

async function fetchNasdaq(path) {
	const res = await fetchTimeout(`https://api.nasdaq.com${path}`, {
		timeoutMs: 12_000,
		headers: UA,
	});
	if (!res.ok) throw new Error(`Nasdaq HTTP ${res.status}`);
	return res.json();
}

function earnings(json, date) {
	const rows = json?.data?.rows;
	if (!Array.isArray(rows)) return [];
	return rows.map((r) => ({
		id: `earnings:${date}:${text(r.symbol)}`,
		type: 'earnings',
		date,
		symbol: text(r.symbol).toUpperCase(),
		name: text(r.name),
		time: EARNINGS_TIME[text(r.time)] || text(r.time) || 'Not supplied',
		marketCap: num(r.marketCap),
		epsForecast: r.epsForecast == null || text(r.epsForecast) === 'N/A' ? null : text(r.epsForecast),
		lastYearEps: r.lastYearEPS == null || text(r.lastYearEPS) === 'N/A' ? null : text(r.lastYearEPS),
		quarterEnding: text(r.fiscalQuarterEnding),
		source: 'nasdaq',
		delayed: true,
	}));
}

function dividends(json, date) {
	const rows = json?.data?.calendar?.rows;
	if (!Array.isArray(rows)) return [];
	return rows.map((r) => ({
		id: `dividend:${date}:${text(r.symbol)}`,
		type: 'dividends',
		date: isoDate(r.dividend_Ex_Date) || date,
		symbol: text(r.symbol).toUpperCase(),
		name: text(r.companyName),
		exDate: isoDate(r.dividend_Ex_Date),
		paymentDate: isoDate(r.payment_Date),
		recordDate: isoDate(r.record_Date),
		amount: num(r.dividend_Rate),
		annualDividend: num(r.indicated_Annual_Dividend),
		announcementDate: isoDate(r.announcement_Date),
		source: 'nasdaq',
		delayed: true,
	}));
}

function ipoRows(table, state, month) {
	const rows = table?.rows;
	if (!Array.isArray(rows)) return [];
	return rows.map((r, index) => ({
		id: `ipo:${month}:${state}:${text(r.proposedTickerSymbol) || index}`,
		type: 'ipos',
		date: isoDate(r.pricedDate) || month,
		symbol: text(r.proposedTickerSymbol).toUpperCase(),
		name: text(r.companyName),
		exchange: text(r.proposedExchange),
		price: num(r.proposedSharePrice),
		shares: num(r.sharesOffered),
		offerAmount: num(r.dollarValueOfSharesOffered),
		status: state,
		dealStatus: text(r.dealStatus) || state,
		source: 'nasdaq',
		delayed: true,
	}));
}

function ipos(json, month) {
	const data = json?.data || {};
	return [
		...ipoRows(data.priced, 'priced', month),
		...ipoRows(data.upcoming?.upcomingTable, 'upcoming', month),
		...ipoRows(data.filed?.filedTable, 'filed', month),
		...ipoRows(data.withdrawn?.withdrawnTable, 'withdrawn', month),
	];
}

export default async (req, res) => {
	const type = String(req.query.type || 'earnings').toLowerCase();
	const today = new Date().toISOString().slice(0, 10);
	const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || '')) ? String(req.query.date) : today;
	const month = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : date.slice(0, 7);
	const key = `${type}:${type === 'ipos' ? month : date}`;
	const hit = cached(key, 15 * 60_000);
	if (hit) return res.json(hit);

	try {
		if (type === 'earnings') {
			const json = await fetchNasdaq(`/api/calendar/earnings?date=${encodeURIComponent(date)}`);
			const payload = {
				available: Array.isArray(json?.data?.rows),
				type,
				date,
				source: 'nasdaq',
				delayed: true,
				asOf: text(json?.data?.asOf),
				rows: earnings(json, date),
			};
			return res.json(remember(key, payload, 15 * 60_000));
		}
		if (type === 'dividends') {
			const json = await fetchNasdaq(`/api/calendar/dividends?date=${encodeURIComponent(date)}`);
			const payload = {
				available: Array.isArray(json?.data?.calendar?.rows),
				type,
				date,
				source: 'nasdaq',
				delayed: true,
				asOf: text(json?.data?.calendar?.asOf),
				rows: dividends(json, date),
			};
			return res.json(remember(key, payload, 15 * 60_000));
		}
		if (type === 'ipos') {
			const json = await fetchNasdaq(`/api/ipo/calendar?date=${encodeURIComponent(month)}`);
			const rows = ipos(json, month);
			const payload = {
				available: Array.isArray(json?.data?.priced?.rows) || rows.length > 0,
				type,
				month,
				source: 'nasdaq',
				delayed: true,
				asOf: text(json?.data?.priced?.asOf),
				rows,
			};
			return res.json(remember(key, payload, 30 * 60_000));
		}
		return res.status(422).json({ error: 'type must be earnings, dividends or ipos' });
	} catch (err) {
		return res.json({
			available: false,
			type,
			date: type === 'ipos' ? month : date,
			source: 'nasdaq',
			delayed: true,
			reason: String(err?.message || 'Calendar provider unavailable'),
			rows: [],
		});
	}
};
