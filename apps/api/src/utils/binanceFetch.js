// Binance market-data fetch with a DNS fallback.
//
// Some networks hand Node a resolver that blackholes finance/crypto domains
// even though the public resolver and the exchange itself are healthy. The
// browser then falls back to our server-side order-flow proxy, and that proxy
// must not inherit the same DNS failure. Try the normal fetch first, then
// resolve through a public resolver and connect to the resolved address while
// preserving the original Host/SNI.

import https from 'node:https';
import { Resolver, lookup } from 'node:dns/promises';
import { fetchTimeout } from './fetchTimeout.js';

const PUBLIC_RESOLVER = new Resolver();
PUBLIC_RESOLVER.setServers(['1.1.1.1', '8.8.8.8']);

function withTimeout(promise, ms) {
	return Promise.race([
		promise,
		new Promise((_, reject) => {
			const timer = setTimeout(() => reject(new Error('dns timeout')), ms);
			timer.unref?.();
		}),
	]);
}

async function resolveAddress(hostname) {
	try {
		const found = await withTimeout(lookup(hostname), 1500);
		if (found?.address) return found;
	} catch { /* fall through to public resolver */ }
	try {
		const addresses = await withTimeout(PUBLIC_RESOLVER.resolve4(hostname), 2500);
		if (addresses?.[0]) return { address: addresses[0], family: 4 };
	} catch { /* try IPv6 */ }
	try {
		const addresses = await withTimeout(PUBLIC_RESOLVER.resolve6(hostname), 2500);
		if (addresses?.[0]) return { address: addresses[0], family: 6 };
	} catch { /* no address */ }
	return null;
}

function getJsonViaAddress(url, { address, family, timeoutMs }) {
	return new Promise((resolve, reject) => {
		const parsed = new URL(url);
		const req = https.request({
			protocol: parsed.protocol,
			hostname: parsed.hostname,
			port: parsed.port || 443,
			path: `${parsed.pathname}${parsed.search}`,
			method: 'GET',
			headers: { accept: 'application/json', 'user-agent': 'TradingBible/1.0' },
			lookup: (_hostname, options, callback) => {
				if (options?.all) callback(null, [{ address, family }]);
				else callback(null, address, family);
			},
			timeout: timeoutMs,
		}, (res) => {
			let body = '';
			res.setEncoding('utf8');
			res.on('data', (chunk) => { body += chunk; });
			res.on('end', () => {
				if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
					reject(new Error(`http ${res.statusCode || 'unknown'}`));
					return;
				}
				try {
					resolve(JSON.parse(body));
				} catch (err) {
					reject(err);
				}
			});
		});
		req.on('timeout', () => req.destroy(new Error('timeout')));
		req.on('error', reject);
		req.end();
	});
}

export async function fetchBinanceJson(url, { timeoutMs = 8000 } = {}) {
	let firstError = null;
	try {
		const res = await fetchTimeout(url, { timeoutMs: Math.min(timeoutMs, 3500) });
		if (res.ok) return await res.json();
		firstError = new Error(`http ${res.status}`);
	} catch (err) {
		firstError = err;
	}

	const hostname = new URL(url).hostname;
	const resolved = await resolveAddress(hostname);
	if (!resolved) throw firstError || new Error('dns resolution failed');
	return getJsonViaAddress(url, { ...resolved, timeoutMs });
}
