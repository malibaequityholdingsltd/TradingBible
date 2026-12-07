// Macro map: country-level growth, inflation, unemployment, debt, population
// and GDP per capita from the World Bank API. Public, keyless and annual.
// Missing observations stay null; the UI labels coverage instead of filling.

import { fetchTimeout } from '../utils/fetchTimeout.js';

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; TradingBible/1.0)' };
const COUNTRIES = [
	'US', 'CN', 'JP', 'DE', 'GB', 'FR', 'IT', 'CA', 'BR', 'IN', 'AU', 'KR',
	'MX', 'ID', 'TR', 'SA', 'ZA', 'NG', 'EG', 'AR', 'RU', 'CH', 'SE', 'NO',
	'ES', 'NL', 'PL', 'TH', 'VN', 'PH', 'MY', 'SG', 'NZ', 'CL', 'CO', 'PE',
	'AE', 'IL',
];
const INDICATORS = {
	gdpGrowth: 'NY.GDP.MKTP.KD.ZG',
	inflation: 'FP.CPI.TOTL.ZG',
	unemployment: 'SL.UEM.TOTL.ZS',
	debt: 'GC.DOD.TOTL.GD.ZS',
	gdpPerCapita: 'NY.GDP.PCAP.CD',
	population: 'SP.POP.TOTL',
};
const cache = new Map();

function cached(key, ttlMs) {
	const hit = cache.get(key);
	if (hit && hit.expires > Date.now()) return hit.value;
	cache.delete(key);
	return null;
}
function remember(key, value, ttlMs) {
	cache.set(key, { value, expires: Date.now() + ttlMs });
	return value;
}
function num(v) {
	const n = Number(v);
	return Number.isFinite(n) ? n : null;
}

async function worldBank(path) {
	const res = await fetchTimeout(`https://api.worldbank.org/v2/${path}`, {
		timeoutMs: 15_000,
		headers: UA,
	});
	if (!res.ok) throw new Error(`World Bank HTTP ${res.status}`);
	return res.json();
}

function latestByCountry(rows) {
	const map = new Map();
	for (const row of rows || []) {
		const iso = row?.countryiso3code;
		const value = num(row?.value);
		if (!iso || value == null) continue;
		const year = Number(row.date);
		const current = map.get(iso);
		if (!current || year > current.year) map.set(iso, { value, year });
	}
	return map;
}

export default async (req, res) => {
	const key = 'macro-map:v1';
	const hit = cached(key, 6 * 60 * 60_000);
	if (hit) return res.json(hit);
	const byIso2 = new Map();
	let lastUpdated = null;
	try {
		const meta = await worldBank(`country/${COUNTRIES.join(';')}?format=json&per_page=100`);
		lastUpdated = meta?.[0]?.lastupdated || null;
		for (const country of meta?.[1] || []) {
			byIso2.set(country.iso2Code, country);
		}
	} catch {
		// Country metadata is helpful, not required. Keep going.
	}

	const results = await Promise.allSettled(Object.entries(INDICATORS).map(async ([field, code]) => {
		const json = await worldBank(`country/${COUNTRIES.join(';')}/indicator/${code}?format=json&per_page=500&date=2019:2026`);
		if (!lastUpdated) lastUpdated = json?.[0]?.lastupdated || null;
		return [field, latestByCountry(json?.[1] || [])];
	}));
	const values = {};
	for (const result of results) {
		if (result.status !== 'fulfilled') continue;
		values[result.value[0]] = result.value[1];
	}

	const countries = COUNTRIES.map((iso2) => {
		const meta = byIso2.get(iso2);
		const iso3 = meta?.id || iso2;
		const pick = (field) => values[field]?.get(iso3) || null;
		const gdp = pick('gdpGrowth');
		const inflation = pick('inflation');
		const unemployment = pick('unemployment');
		const debt = pick('debt');
		const perCapita = pick('gdpPerCapita');
		const population = pick('population');
		return {
			iso2,
			iso3,
			name: meta?.name || iso2,
			region: meta?.region?.value || 'Unclassified',
			income: meta?.incomeLevel?.value || 'Unclassified',
			capital: meta?.capitalCity || null,
			year: Math.max(
				gdp?.year || 0,
				inflation?.year || 0,
				unemployment?.year || 0,
				debt?.year || 0,
				perCapita?.year || 0,
				population?.year || 0,
			) || null,
			years: {
				gdpGrowth: gdp?.year ?? null,
				inflation: inflation?.year ?? null,
				unemployment: unemployment?.year ?? null,
				debt: debt?.year ?? null,
				gdpPerCapita: perCapita?.year ?? null,
				population: population?.year ?? null,
			},
			gdpGrowth: gdp?.value ?? null,
			inflation: inflation?.value ?? null,
			unemployment: unemployment?.value ?? null,
			debt: debt?.value ?? null,
			gdpPerCapita: perCapita?.value ?? null,
			population: population?.value ?? null,
		};
	});
	const payload = {
		available: countries.some((c) => [c.gdpGrowth, c.inflation, c.unemployment, c.debt, c.gdpPerCapita].some((v) => v != null)),
		source: 'world-bank',
		delayed: true,
		cadence: 'annual',
		updated: lastUpdated,
		indicators: {
			gdpGrowth: 'GDP growth (annual %)',
			inflation: 'Inflation, consumer prices (annual %)',
			unemployment: 'Unemployment, total (% of labour force)',
			debt: 'Central government debt (% of GDP)',
			gdpPerCapita: 'GDP per capita (current US$)',
			population: 'Population, total',
		},
		countries,
	};
	return res.json(remember(key, payload, 6 * 60 * 60_000));
};
