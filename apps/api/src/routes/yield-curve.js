// US Treasury daily par yield curve. Public CSV, no key.
// Returns the latest curve plus recent history for the 2s10s and 3m10y spreads.

import { fetchTimeout } from '../utils/fetchTimeout.js';

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; TradingBible/1.0)' };
const cache = new Map();

const MATURITY_MONTHS = {
	'1 Mo': 1,
	'1.5 Month': 1.5,
	'2 Mo': 2,
	'3 Mo': 3,
	'4 Mo': 4,
	'6 Mo': 6,
	'1 Yr': 12,
	'2 Yr': 24,
	'3 Yr': 36,
	'5 Yr': 60,
	'7 Yr': 84,
	'10 Yr': 120,
	'20 Yr': 240,
	'30 Yr': 360,
};

function parseCsv(text) {
	const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
	if (lines.length < 2) return [];
	const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim());
	return lines.slice(1).map((line) => {
		const cells = line.split(',');
		const row = {};
		headers.forEach((header, index) => {
			row[header] = String(cells[index] ?? '').replace(/^"|"$/g, '').trim();
		});
		return row;
	}).filter((row) => row.Date);
}

function isoDate(usDate) {
	const match = String(usDate || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	if (!match) return usDate;
	const [, m, d, y] = match;
	return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

async function fetchYear(year) {
	const key = `yield:${year}`;
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.value;
	const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${year}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${year}&page&_format=csv`;
	const res = await fetchTimeout(url, { timeoutMs: 12_000, headers: UA });
	if (!res.ok) throw new Error(`Treasury HTTP ${res.status}`);
	const rows = parseCsv(await res.text());
	if (!rows.length) throw new Error('Treasury CSV empty');
	if (cache.size > 20) cache.clear();
	cache.set(key, { value: rows, expires: Date.now() + 60 * 60_000 });
	return rows;
}

function rowCurve(row) {
	return Object.entries(MATURITY_MONTHS).flatMap(([label, months]) => {
		const value = Number(row[label]);
		return Number.isFinite(value) ? [{ label, months, yield: value }] : [];
	});
}

export default async (req, res) => {
	const year = /^\d{4}$/.test(String(req.query.year || '')) ? Number(req.query.year) : new Date().getUTCFullYear();
	try {
		const settled = await Promise.allSettled([fetchYear(year), fetchYear(year - 1)]);
		const byDate = new Map();
		for (const result of settled) {
			if (result.status !== 'fulfilled') continue;
			for (const row of result.value) byDate.set(row.Date, row);
		}
		const rows = [...byDate.values()];
		if (!rows.length) throw new Error('Treasury CSV empty');
		const sorted = rows.sort((a, b) => Date.parse(a.Date) - Date.parse(b.Date));
		const latest = sorted[sorted.length - 1];
		const curve = rowCurve(latest);
		const history = sorted.slice(-260).map((row) => ({
			date: isoDate(row.Date),
			'3m': Number(row['3 Mo']) || null,
			'2y': Number(row['2 Yr']) || null,
			'10y': Number(row['10 Yr']) || null,
			'30y': Number(row['30 Yr']) || null,
			spread2s10s: Number.isFinite(Number(row['10 Yr'])) && Number.isFinite(Number(row['2 Yr']))
				? Number((Number(row['10 Yr']) - Number(row['2 Yr'])).toFixed(2))
				: null,
			spread3m10y: Number.isFinite(Number(row['10 Yr'])) && Number.isFinite(Number(row['3 Mo']))
				? Number((Number(row['10 Yr']) - Number(row['3 Mo'])).toFixed(2))
				: null,
		}));
		const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;
		const point = (label) => curve.find((p) => p.label === label)?.yield ?? null;
		return res.json({
			available: curve.length > 0,
			source: 'us-treasury',
			delayed: true,
			asOf: isoDate(latest?.Date),
			previousAsOf: isoDate(previous?.Date),
			curve,
			previousCurve: previous ? rowCurve(previous) : [],
			history,
			spreads: {
				'2s10s': point('10 Yr') != null && point('2 Yr') != null ? Number((point('10 Yr') - point('2 Yr')).toFixed(2)) : null,
				'3m10y': point('10 Yr') != null && point('3 Mo') != null ? Number((point('10 Yr') - point('3 Mo')).toFixed(2)) : null,
			},
		});
	} catch (err) {
		return res.json({
			available: false,
			source: 'us-treasury',
			delayed: true,
			reason: String(err?.message || 'Treasury feed unavailable'),
			curve: [],
			history: [],
			spreads: {},
		});
	}
};
