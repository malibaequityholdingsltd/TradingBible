// Live economic calendar sourced from Forex Factory's public weekly feed
// (forexfactory.com/calendar, distributed as JSON via faireconomy.media).
// Returns real scheduled macro events with impact, forecast, previous and
// actual values. Falls back to a truthful "unavailable" payload on failure
// rather than fabricating events.
// Admin-curated events (admin_integrations key "cal_event:*") are merged in.

import { supabaseRest } from '../utils/supabaseClient.js';
import { fetchTimeout } from '../utils/fetchTimeout.js';

const FF_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const NASDAQ_ECON_URL = 'https://api.nasdaq.com/api/calendar/economicevents';
const NASDAQ_UA = {
	'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
	Accept: 'application/json, text/plain, */*',
};

// The weekly feed rate-limits aggressively (Cloudflare 429 with a several
// minute Retry-After). Cache successful weeks and stale data, and fall back to
// Nasdaq's public daily calendar rather than returning an empty calendar.
const FF_CACHE_MS = 15 * 60 * 1000;
const NASDAQ_CACHE_MS = 10 * 60 * 1000;
let ffCache = null;
let nasdaqCache = null;

const IMPACT_MAP = {
	High: 'high',
	Medium: 'medium',
	Low: 'low',
	Holiday: 'low',
};

function parseTime(dateStr) {
	const t = Date.parse(dateStr);
	return Number.isNaN(t) ? null : t;
}

function clean(value) {
	const text = String(value ?? '').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
	return text || null;
}

function dateKey(date) {
	return date.toISOString().slice(0, 10);
}

function parseNasdaqTime(date, value) {
	const raw = String(value || '').trim();
	if (/^(all\s*day|24h)$/i.test(raw)) {
		return { time: Date.parse(`${date}T00:00:00Z`), allDay: true };
	}
	const match = raw.match(/^(\d{1,2}):(\d{2})$/);
	if (!match) return { time: null, allDay: false };
	const time = Date.parse(`${date}T${match[1].padStart(2, '0')}:${match[2]}:00Z`);
	return { time: Number.isNaN(time) ? null : time, allDay: false };
}

function nasdaqImpact(name) {
	// Nasdaq does not publish an impact rating. This is a transparent label,
	// not an exchange-provided field: major macro releases are marked high and
	// everything else is left medium so the UI has a useful filter.
	return /\b(cpi|consumer price|ppi|producer price|nonfarm|non-farm|payroll|fomc|interest rate|gdp|unemployment|retail sales|pmi|ism)\b/i.test(name)
		? 'high'
		: 'medium';
}

async function nasdaqEventsForDate(date) {
	const res = await fetchTimeout(`${NASDAQ_ECON_URL}?date=${encodeURIComponent(date)}`, {
		timeoutMs: 9_000,
		headers: NASDAQ_UA,
	});
	if (!res.ok) throw new Error(`Nasdaq calendar HTTP ${res.status}`);
	const json = await res.json();
	const rows = json?.data?.rows;
	if (!Array.isArray(rows)) throw new Error('Nasdaq calendar shape');
	return rows.map((row, index) => {
		const name = clean(row.eventName) || 'Economic event';
		const { time, allDay } = parseNasdaqTime(date, row.gmt);
		const actual = clean(row.actual);
		return {
			id: `nasdaq-${date}-${index}`,
			country: clean(row.country) || '—',
			name,
			impact: nasdaqImpact(name),
			unit: '',
			time,
			allDay,
			previous: clean(row.previous),
			forecast: clean(row.consensus),
			actual,
			released: actual != null,
			source: 'nasdaq',
			impactEstimated: true,
		};
	}).filter((event) => event.time != null);
}

async function fetchNasdaqWeek() {
	const key = dateKey(new Date());
	if (nasdaqCache && nasdaqCache.key === key && nasdaqCache.expires > Date.now()) {
		return nasdaqCache.events;
	}
	const start = new Date(`${key}T00:00:00Z`);
	const dates = Array.from({ length: 7 }, (_, offset) => {
		const day = new Date(start);
		day.setUTCDate(start.getUTCDate() + offset);
		return dateKey(day);
	});
	const results = await Promise.allSettled(dates.map((date) => nasdaqEventsForDate(date)));
	const events = results
		.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
		.sort((a, b) => (a.time || 0) - (b.time || 0));
	if (events.length) {
		nasdaqCache = { key, expires: Date.now() + NASDAQ_CACHE_MS, events };
	}
	return events;
}

async function fetchCuratedEvents() {
	try {
		const rows = await supabaseRest('/rest/v1/admin_integrations', {
			query: { select: 'key,config,enabled', limit: 500 },
		});
		return (rows || [])
			.filter((r) => r.enabled && String(r.key || '').startsWith('cal_event:'))
			.map((r) => {
				const c = r.config && typeof r.config === 'object' ? r.config : {};
				const time = parseTime(c.time);
				if (!time) return null;
				const actual = c.actual != null && c.actual !== '' ? String(c.actual) : null;
				return {
					id: `curated-${r.key.replace(/[^a-zA-Z0-9]/g, '-')}`,
					country: String(c.country || 'US').slice(0, 8),
					name: String(c.title || 'Economic event').slice(0, 120),
					impact: ['high', 'medium', 'low'].includes(c.impact) ? c.impact : 'medium',
					unit: String(c.unit || '').slice(0, 8),
					time,
					previous: c.previous != null && c.previous !== '' ? String(c.previous) : null,
					forecast: c.forecast != null && c.forecast !== '' ? String(c.forecast) : null,
					actual,
					released: actual != null,
					curated: true,
				};
			})
			.filter(Boolean);
	} catch {
		return [];
	}
}

function parseForexFactory(data) {
	const raw = Array.isArray(data) ? data : [];
	return raw.map((e, i) => {
		const time = parseTime(e.date);
		const actual = e.actual != null && e.actual !== '' ? e.actual : null;
		return {
			id: `ff-${i}`,
			country: e.country || '—',
			name: e.title || 'Economic event',
			impact: IMPACT_MAP[e.impact] || 'low',
			unit: '',
			time,
			previous: e.previous != null && e.previous !== '' ? e.previous : null,
			forecast: e.forecast != null && e.forecast !== '' ? e.forecast : null,
			actual,
			released: actual != null,
			source: 'forexfactory',
		};
	}).filter((e) => e.time).sort((a, b) => a.time - b.time);
}

export async function fetchWeekEvents() {
	const curated = await fetchCuratedEvents();
	try {
		const upstream = await fetchTimeout(FF_URL, {
			timeoutMs: 10_000,
			headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TradingBible/1.0)' },
		});
		if (!upstream.ok) throw new Error(`Provider error (${upstream.status})`);
		const events = parseForexFactory(await upstream.json());
		if (!events.length) throw new Error('Forex Factory returned no events');
		ffCache = { expires: Date.now() + FF_CACHE_MS, events };
		const merged = [...curated, ...events].sort((a, b) => a.time - b.time);
		return { source: 'forexfactory', available: true, events: merged };
	} catch (err) {
		// A stale copy is still a real, previously received calendar. Label it
		// so the UI does not present it as a fresh fetch.
		if (ffCache?.events?.length) {
			const merged = [...curated, ...ffCache.events].sort((a, b) => a.time - b.time);
			return {
				source: 'forexfactory-cache',
				available: true,
				stale: true,
				reason: String(err?.message || 'Forex Factory unavailable; showing the last successful cache.'),
				events: merged,
			};
		}
		const fallback = await fetchNasdaqWeek().catch(() => []);
		if (fallback.length) {
			const merged = [...curated, ...fallback].sort((a, b) => (a.time || 0) - (b.time || 0));
			return {
				source: 'nasdaq',
				available: true,
				delayed: true,
				impactEstimated: true,
				reason: String(err?.message || 'Forex Factory unavailable; using Nasdaq daily calendar.'),
				events: merged,
			};
		}
		return {
			source: 'forexfactory',
			available: false,
			reason: String(err?.message || 'Could not reach the economic calendar feed.'),
			events: curated,
		};
	}
}

export default async (req, res) => {
	return res.json(await fetchWeekEvents());
};
