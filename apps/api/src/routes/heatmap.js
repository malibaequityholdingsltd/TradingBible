// Market heatmap data. Crypto cells pull live 24h stats from Binance; every
// other category resolves through Yahoo's batched spark feed — price plus a
// real period-over-period change from the same history window. If Binance is
// unreachable, crypto falls back to Yahoo quotes, still labelled delayed.
// A provider miss drops that symbol; it never substitutes a synthetic move or
// scales a 24h move into another period.

import { yahooSparkBatch, yahooSymbolFor } from '../utils/yahoo.js';
import { coinGeckoMarkets } from '../utils/coingecko.js';
import { fetchTimeout, firstUpstream } from '../utils/fetchTimeout.js';

const CRYPTO = [
	['BTCUSD', 'BTCUSDT', 'Bitcoin'], ['ETHUSD', 'ETHUSDT', 'Ethereum'],
	['BNBUSD', 'BNBUSDT', 'BNB'], ['XRPUSD', 'XRPUSDT', 'XRP'],
	['SOLUSD', 'SOLUSDT', 'Solana'], ['ADAUSD', 'ADAUSDT', 'Cardano'],
	['DOGEUSD', 'DOGEUSDT', 'Dogecoin'], ['AVAXUSD', 'AVAXUSDT', 'Avalanche'],
	['DOTUSD', 'DOTUSDT', 'Polkadot'], ['LINKUSD', 'LINKUSDT', 'Chainlink'],
	['MATICUSD', 'MATICUSDT', 'Polygon'], ['LTCUSD', 'LTCUSDT', 'Litecoin'],
	['TRXUSD', 'TRXUSDT', 'TRON'], ['ATOMUSD', 'ATOMUSDT', 'Cosmos'],
	['UNIUSD', 'UNIUSDT', 'Uniswap'], ['NEARUSD', 'NEARUSDT', 'NEAR'],
	['APTUSD', 'APTUSDT', 'Aptos'], ['FILUSD', 'FILUSDT', 'Filecoin'],
	['ICPUSD', 'ICPUSDT', 'Internet Computer'], ['ETCUSD', 'ETCUSDT', 'Ethereum Classic'],
	['ARBUSD', 'ARBUSDT', 'Arbitrum'], ['OPUSD', 'OPUSDT', 'Optimism'],
	['SUIUSD', 'SUIUSDT', 'Sui'], ['SEIUSD', 'SEIUSDT', 'Sei'],
	['TIAUSD', 'TIAUSDT', 'Celestia'], ['ONDOUSD', 'ONDOUSDT', 'Ondo'],
	['INJUSD', 'INJUSDT', 'Injective'], ['STXUSD', 'STXUSDT', 'Stacks'],
	['IMXUSD', 'IMXUSDT', 'Immutable'], ['HBARUSD', 'HBARUSDT', 'Hedera'],
	['VETUSD', 'VETUSDT', 'VeChain'], ['ALGOUSD', 'ALGOUSDT', 'Algorand'],
	['QNTUSD', 'QNTUSDT', 'Quant'], ['GRTUSD', 'GRTUSDT', 'The Graph'],
	['THETAUSD', 'THETAUSDT', 'Theta'], ['EGLDUSD', 'EGLDUSDT', 'MultiversX'],
	['RUNEUSD', 'RUNEUSDT', 'THORChain'], ['KASUSD', 'KASUSDT', 'Kaspa'],
	['FETUSD', 'FETUSDT', 'Fetch.ai'], ['RENDERUSD', 'RENDERUSDT', 'Render'],
	['GALAUSD', 'GALAUSDT', 'Gala'], ['SANDUSD', 'SANDUSDT', 'Sandbox'],
	['MANAUSD', 'MANAUSDT', 'Decentraland'], ['AXSUSD', 'AXSUSDT', 'Axie Infinity'],
	['AAVEUSD', 'AAVEUSDT', 'Aave'], ['MKRUSD', 'MKRUSDT', 'Maker'],
	['LDOUSD', 'LDOUSDT', 'Lido'], ['ENAUSD', 'ENAUSDT', 'Ethena'],
	['PENDLEUSD', 'PENDLEUSDT', 'Pendle'], ['JUPUSD', 'JUPUSDT', 'Jupiter'],
	['PYTHUSD', 'PYTHUSDT', 'Pyth'], ['WLDUSD', 'WLDUSDT', 'Worldcoin'],
	['PEPEUSD', 'PEPEUSDT', 'Pepe'], ['SHIBUSD', 'SHIBUSDT', 'Shiba Inu'],
	['BONKUSD', 'BONKUSDT', 'Bonk'], ['WIFUSD', 'WIFUSDT', 'dogwifhat'],
	['FLOKIUSD', 'FLOKIUSDT', 'Floki'], ['JASMYUSD', 'JASMYUSDT', 'JasmyCoin'],
	['ORDIUSD', 'ORDIUSDT', 'Ordinals'], ['BLURUSD', 'BLURUSDT', 'Blur'],
];

const FOREX = [
	['EURUSD', 'Euro', 1.084], ['GBPUSD', 'British Pound', 1.271], ['USDJPY', 'US/Yen', 156.8],
	['USDCHF', 'US/Swiss', 0.902], ['AUDUSD', 'Aussie', 0.662], ['USDCAD', 'US/Canada', 1.368],
	['NZDUSD', 'Kiwi', 0.612], ['EURGBP', 'Euro/Pound', 0.853], ['EURJPY', 'Euro/Yen', 170.1],
	['GBPJPY', 'Pound/Yen', 191.4], ['AUDJPY', 'Aussie/Yen', 103.8], ['CHFJPY', 'Swiss/Yen', 173.9],
	['EURCHF', 'Euro/Swiss', 0.95], ['EURAUD', 'Euro/Aussie', 1.65], ['EURNZD', 'Euro/Kiwi', 1.78],
	['EURCAD', 'Euro/Canada', 1.49], ['EURSEK', 'Euro/Sweden', 11.8], ['EURNOK', 'Euro/Norway', 11.9],
	['EURZAR', 'Euro/Rand', 19.7], ['EURMXN', 'Euro/Peso', 22.2], ['GBPAUD', 'Pound/Aussie', 1.93],
	['GBPCAD', 'Pound/Canada', 1.74], ['GBPNZD', 'Pound/Kiwi', 2.08], ['GBPCHF', 'Pound/Swiss', 1.14],
	['GBPZAR', 'Pound/Rand', 23.6], ['AUDCAD', 'Aussie/Canada', 0.91], ['AUDNZD', 'Aussie/Kiwi', 1.09],
	['AUDCHF', 'Aussie/Swiss', 0.60], ['NZDCAD', 'Kiwi/Canada', 0.84], ['NZDCHF', 'Kiwi/Swiss', 0.55],
	['NZDJPY', 'Kiwi/Yen', 96.0], ['CADJPY', 'Canada/Yen', 114.5], ['CADCHF', 'Canada/Swiss', 0.66],
	['USDSGD', 'US/Singapore', 1.35], ['USDHKD', 'US/HK Dollar', 7.79], ['USDMXN', 'US/Peso', 20.5],
	['USDZAR', 'US/Rand', 18.2], ['USDTRY', 'US/Lira', 34.0], ['USDSEK', 'US/Sweden', 10.9],
	['USDNOK', 'US/Norway', 11.1],
];

const COMMODITY = [
	['XAUUSD', 'Gold', 2340], ['XAGUSD', 'Silver', 30.4], ['WTIUSD', 'Crude Oil WTI', 78.5],
	['BRENT', 'Brent Oil', 82.9], ['NATGAS', 'Natural Gas', 2.9], ['COPPER', 'Copper', 4.5],
	['PLATINUM', 'Platinum', 1010], ['PALLADIUM', 'Palladium', 985], ['WHEAT', 'Wheat', 592],
	['CORN', 'Corn', 445], ['SOYUSD', 'Soybeans', 1050], ['SUGARUSD', 'Sugar', 22.5],
	['COFFEEUSD', 'Coffee', 245], ['COCOAUSD', 'Cocoa', 7200], ['COTTONUSD', 'Cotton', 72],
	['ALUMUSD', 'Aluminum', 2450], ['ZINCUSD', 'Zinc', 2900], ['NICKELUSD', 'Nickel', 16000],
	['GASOLINEUSD', 'Gasoline', 2.1], ['HEATOILUSD', 'Heating Oil', 2.4],
];

const SECTOR = [
	['XLK', 'Technology'], ['XLF', 'Finance'], ['XLV', 'Healthcare'], ['XLE', 'Energy'],
	['XLY', 'Consumer'], ['XLI', 'Industrials'], ['XLB', 'Materials'], ['XLU', 'Utilities'],
	['XLRE', 'Real Estate'], ['XLC', 'Communication'],
	['XBI', 'Biotech'], ['XOP', 'Oil & Gas'], ['XHB', 'Homebuilders'], ['XRT', 'Retail'],
	['KRE', 'Regional Banks'], ['SMH', 'Semiconductors'], ['XME', 'Metals & Mining'],
	['XAR', 'Aerospace & Defense'], ['TAN', 'Solar'], ['JETS', 'Airlines'],
];

const ETF = [
	['SPY', 'S&P 500 ETF'], ['QQQ', 'Nasdaq 100 ETF'], ['DIA', 'Dow 30 ETF'], ['IWM', 'Russell 2000 ETF'],
	['VTI', 'Total US Market ETF'], ['VOO', 'Vanguard S&P 500 ETF'], ['IVV', 'iShares S&P 500 ETF'],
	['VEA', 'Developed Markets ETF'], ['VWO', 'Emerging Markets ETF'], ['IEFA', 'Core MSCI EAFE ETF'],
	['AGG', 'US Aggregate Bond ETF'], ['BND', 'Total Bond Market ETF'], ['TLT', '20+ Year Treasury ETF'],
	['IEF', '7-10 Year Treasury ETF'], ['SHY', '1-3 Year Treasury ETF'], ['LQD', 'Investment Grade Credit ETF'],
	['HYG', 'High Yield Credit ETF'], ['GLD', 'Gold ETF'], ['SLV', 'Silver ETF'], ['USO', 'Crude Oil ETF'],
	['XLE', 'Energy Select Sector ETF'], ['XLK', 'Technology Select Sector ETF'], ['XLF', 'Financial Select Sector ETF'],
	['XLV', 'Health Care Select Sector ETF'], ['XLY', 'Consumer Discretionary ETF'], ['XLI', 'Industrial Select Sector ETF'],
	['XLB', 'Materials Select Sector ETF'], ['XLU', 'Utilities Select Sector ETF'], ['XLRE', 'Real Estate Select Sector ETF'],
	['XLC', 'Communication Services ETF'], ['SMH', 'Semiconductor ETF'], ['SOXX', 'Semiconductor ETF'],
	['XBI', 'Biotech ETF'], ['KRE', 'Regional Banks ETF'], ['XRT', 'Retail ETF'], ['XHB', 'Homebuilders ETF'],
	['JETS', 'Airlines ETF'], ['TAN', 'Solar ETF'], ['ICLN', 'Clean Energy ETF'], ['ARKK', 'ARK Innovation ETF'],
	['ARKG', 'ARK Genomic ETF'], ['ARKW', 'ARK Next Generation ETF'], ['IBIT', 'Spot Bitcoin ETF'],
	['FBTC', 'Fidelity Bitcoin ETF'], ['BITO', 'Bitcoin Futures ETF'], ['UUP', 'US Dollar Index ETF'],
	['FXE', 'Euro Currency ETF'], ['FXY', 'Japanese Yen ETF'], ['EEM', 'Emerging Markets ETF'], ['EWJ', 'Japan ETF'],
];

const STOCK = [
	['AAPL', 'Apple', 224.5], ['MSFT', 'Microsoft', 428], ['GOOGL', 'Alphabet', 178],
	['AMZN', 'Amazon', 186], ['TSLA', 'Tesla', 248], ['META', 'Meta', 512], ['NVDA', 'NVIDIA', 128],
	['JPM', 'JPMorgan', 205], ['V', 'Visa', 276], ['WMT', 'Walmart', 68], ['JNJ', 'J&J', 148],
	['PG', 'P&G', 168], ['MA', 'Mastercard', 458], ['HD', 'Home Depot', 348], ['XOM', 'Exxon', 112],
	['BAC', 'Bank of America', 40], ['KO', 'Coca-Cola', 63], ['PEP', 'PepsiCo', 168],
	['NFLX', 'Netflix', 678], ['ADBE', 'Adobe', 520], ['CRM', 'Salesforce', 258],
	['INTC', 'Intel', 31], ['AMD', 'AMD', 158], ['DIS', 'Disney', 98], ['ORCL', 'Oracle', 142],
	['CSCO', 'Cisco', 48], ['PFE', 'Pfizer', 28], ['NKE', 'Nike', 76], ['MCD', "McDonald's", 258],
	['T', 'AT&T', 19], ['VZ', 'Verizon', 40], ['ABBV', 'AbbVie', 178], ['CVX', 'Chevron', 156],
	['WFC', 'Wells Fargo', 60], ['MRK', 'Merck', 128], ['COST', 'Costco', 848], ['TMO', 'Thermo', 578],
	['ACN', 'Accenture', 328], ['DHR', 'Danaher', 248], ['LIN', 'Linde', 438], ['TXN', 'Texas Inst', 198],
	['QCOM', 'Qualcomm', 168], ['HON', 'Honeywell', 208], 	['UPS', 'UPS', 138], ['PM', 'Philip Morris', 102],
	['IBM', 'IBM', 178], ['GE', 'GE', 168], ['CAT', 'Caterpillar', 338], ['BA', 'Boeing', 178],
	['GS', 'Goldman Sachs', 458],
	['AVGO', 'Broadcom', 240], ['LLY', 'Eli Lilly', 770], ['UNH', 'UnitedHealth', 510],
	['AMAT', 'Applied Materials', 180], ['MU', 'Micron', 105], ['LRCX', 'Lam Research', 85],
	['KLAC', 'KLA', 700], ['ADI', 'Analog Devices', 220], ['PANW', 'Palo Alto', 380],
	['NOW', 'ServiceNow', 900], ['INTU', 'Intuit', 640], ['AMGN', 'Amgen', 270],
	['GILD', 'Gilead', 95], ['ISRG', 'Intuitive Surgical', 540], ['SYK', 'Stryker', 360],
	['BSX', 'Boston Scientific', 85], ['SHW', 'Sherwin-Williams', 350], ['APD', 'Air Products', 300],
	['NEE', 'NextEra', 80], ['DUK', 'Duke Energy', 115], ['AMT', 'American Tower', 230],
	['PLD', 'Prologis', 125], ['EQIX', 'Equinix', 800], ['MDLZ', 'Mondelez', 60],
	['CL', 'Colgate', 95], ['BKNG', 'Booking', 5200], ['RCL', 'Royal Caribbean', 240],
	['UAL', 'United Airlines', 85], ['DAL', 'Delta', 60], ['FDX', 'FedEx', 275],
	['UNP', 'Union Pacific', 250], ['CSX', 'CSX', 33], ['MMM', '3M', 135],
	["LOW", "Lowe's", 225], ['TJX', 'TJX', 120], ['F', 'Ford', 11], ['GM', 'General Motors', 55],
	['MO', 'Altria', 55], ['ADP', 'ADP', 290], ['MSI', 'Motorola', 440],
	['NOC', 'Northrop', 580], ['LMT', 'Lockheed', 600], ['RTX', 'RTX', 130],
	['D', 'Dominion', 60], ['EXC', 'Exelon', 40], ['WM', 'Waste Mgmt', 210],
	['EMR', 'Emerson', 115], ['ETN', 'Eaton', 340], ['AFL', 'Aflac', 110], ['PRU', 'Prudential', 115],
];

const PERIODS = ['1h', '4h', '1d', '1w', '1M', '1Y'];

// Yahoo spark range/interval per period. `points` is the number of closes
// compared for period-over-period change; 0 uses the quote's own daily move.
const SPARK_PERIOD = {
	'1h': { range: '1d', interval: '60m', points: 2 },
	'4h': { range: '5d', interval: '60m', points: 4 },
	'1d': { range: '1d', interval: '5m', points: 0 },
	'1w': { range: '1mo', interval: '1d', points: 7 },
	'1M': { range: '3mo', interval: '1d', points: 30 },
	'1Y': { range: '2y', interval: '1wk', points: 52 },
};
// Yahoo's spark endpoint accepts at most 20 symbols per request; above that
// it returns an empty result rather than an error.
const SPARK_BATCH = 20;

// Bounded parallelism for the spark batch pool. Yahoo throttles if every
// category fires at once, so batches queue three at a time.
async function mapLimit(items, limit, fn) {
	const out = new Array(items.length);
	let index = 0;
	const workers = new Array(Math.min(limit, items.length)).fill(null).map(async () => {
		while (index < items.length) {
			const current = index++;
			try { out[current] = await fn(items[current], current); }
			catch { out[current] = null; }
		}
	});
	await Promise.all(workers);
	return out;
}

function requestedRows(entries, market) {
	return entries
		.map(([disp, name]) => ({ disp, name, market, ySym: yahooSymbolFor(disp) }))
		.filter((entry) => entry.ySym);
}

async function fetchYahooQuotes(requested, period) {
	const spec = SPARK_PERIOD[period] || SPARK_PERIOD['1d'];
	const symbols = [...new Set(requested.map((entry) => entry.ySym))];
	const batches = [];
	for (let i = 0; i < symbols.length; i += SPARK_BATCH) {
		batches.push(symbols.slice(i, i + SPARK_BATCH));
	}
	const results = await mapLimit(
		batches,
		3,
		(batch) => yahooSparkBatch(batch, spec).catch(() => new Map()),
	);
	const quotes = new Map();
	for (const batch of results || []) {
		if (!batch) continue;
		for (const [symbol, quote] of batch) quotes.set(symbol, quote);
	}
	return quotes;
}

function cellsFromYahoo(requested, quotes) {
	return requested.map(({ disp, name, ySym, market }) => {
		const quote = quotes.get(ySym);
		if (!quote) return null;
		return {
			symbol: disp,
			name,
			price: quote.price,
			changePercent: quote.changePercent,
			changeAmount: quote.changeAmount,
			volume: quote.volume || 0,
			quoteVolume: 0,
			live: quote.live === true,
			delayed: quote.delayed === true,
			source: quote.source || 'yahoo',
			market,
		};
	}).filter(Boolean);
}

// Yahoo cells for one category. entries: [displaySymbol, name, base?].
// The batch endpoint keeps a cold 100-symbol category to a handful of
// upstream calls instead of one hundred, while still using each instrument's
// real history for non-1d periods. Missing symbols are dropped, never
// synthesised.
async function yahooCells(entries, period, market) {
	const requested = requestedRows(entries, market);
	const quotes = await fetchYahooQuotes(requested, period);
	return cellsFromYahoo(requested, quotes);
}

// One shared batch pool for every non-crypto category. Deduplicating by
// display symbol avoids paying twice for sector ETFs that also appear in the
// ETF universe.
async function yahooAllCells(period) {
	const requested = [];
	const seen = new Set();
	for (const [market, entries] of [
		['forex', FOREX], ['commodity', COMMODITY], ['sector', SECTOR],
		['stock', STOCK], ['etf', ETF],
	]) {
		for (const row of requestedRows(entries, market)) {
			if (seen.has(row.disp)) continue;
			seen.add(row.disp);
			requested.push(row);
		}
	}
	const quotes = await fetchYahooQuotes(requested, period);
	return cellsFromYahoo(requested, quotes);
}

const GECKO_FIELD = {
	'1h': 'price_change_percentage_1h_in_currency',
	'1d': 'price_change_percentage_24h_in_currency',
	'1w': 'price_change_percentage_7d_in_currency',
	'1M': 'price_change_percentage_30d_in_currency',
	'1Y': 'price_change_percentage_1y_in_currency',
};
// Tokens that changed ticker without changing the TradingBible symbol.
const GECKO_ALIAS = { matic: 'pol', mkr: 'sky' };

// Aggregated crypto fallback. CoinGecko publishes real 1h/24h/7d/30d/1y
// changes in one response; 4h has no matching window, so it is dropped rather
// than borrowing another period's move. This is not exchange live data.
async function coinGeckoCells(period) {
	const field = GECKO_FIELD[period];
	if (!field) return [];
	const coins = await coinGeckoMarkets();
	if (!coins.length) return [];
	const bySymbol = new Map(coins.map((coin) => [String(coin.symbol || '').toLowerCase(), coin]));
	return CRYPTO.map(([disp, , name]) => {
		const base = disp.slice(0, -3).toLowerCase();
		const coin = bySymbol.get(GECKO_ALIAS[base] || base);
		if (!coin) return null;
		const price = Number(coin.current_price);
		const changePercent = Number(coin[field]);
		if (!Number.isFinite(price) || !Number.isFinite(changePercent)) return null;
		const quoteVolume = Number(coin.total_volume) || 0;
		const marketCap = Number(coin.market_cap) || 0;
		return {
			symbol: disp,
			name,
			price: price >= 1 ? +price.toFixed(2) : +price.toFixed(6),
			changePercent: +changePercent.toFixed(2),
			changeAmount: +((price * changePercent) / 100).toFixed(2),
			volume: quoteVolume,
			quoteVolume,
			marketCap,
			live: false,
			delayed: true,
			source: 'coingecko',
		};
	}).filter(Boolean);
}

let binanceDownUntil = 0;
async function cryptoLive(period) {
	// A dead DNS/geo-block must not add 8s to every poll before the fallback
	// runs. Back off for a minute after a failed Binance request.
	if (Date.now() < binanceDownUntil) return [];
	const symbols = CRYPTO.map((c) => c[1]);
	const query = encodeURIComponent(JSON.stringify(symbols));
	try {
		const upstream = await firstUpstream(
			['https://data-api.binance.vision', 'https://api.binance.com', 'https://api.binance.us'],
			(host) => `${host}/api/v3/ticker/24hr?symbols=${query}`,
			{ timeoutMs: 3000 },
		);
		if (!upstream.ok) throw new Error('binance');
		const data = await upstream.json();
		const byId = Object.fromEntries(data.map((t) => [t.symbol, t]));
		// Real period-over-period changes via cached klines (1d comes straight
		// from the 24h ticker). Cache keeps the 15s poll cheap: one Binance
		// batch per TTL window instead of 60 klines requests per poll.
		const realChanges = period === '1d' ? null : await periodChanges(period).catch(() => null);
		if (period !== '1d' && !realChanges) return [];
		return CRYPTO.map(([disp, id, name]) => {
			const t = byId[id];
			if (!t) return null;
			const price = Number(t.lastPrice);
			// For 1d, the 24h ticker change is the actual 1d change. For every
			// other period, require the kline-derived change — do not scale 24h.
			const changePercent = period === '1d'
				? Number(t.priceChangePercent)
				: Number(realChanges?.get(id));
			if (!Number.isFinite(price) || !Number.isFinite(changePercent)) return null;
			const volume = Number(t.volume) || 0; // base-asset volume
			const quoteVolume = Number(t.quoteVolume) || 0; // USDT volume — bubble-size proxy
			return { symbol: disp, name, price: +price.toFixed(2), changePercent: +changePercent.toFixed(2), changeAmount: +((price * changePercent) / 100).toFixed(2), volume, quoteVolume, live: true, delayed: false, source: 'binance' };
		}).filter(Boolean);
	} catch {
		binanceDownUntil = Date.now() + 60_000;
		return [];
	}
}

// Kline window per heatmap period: [interval, candles to compare first-open
// vs last-close]. Cache TTLs keep upstream load negligible.
const PERIOD_KLINES = {
	'1h': ['1h', 3, 60e3], '4h': ['4h', 3, 5 * 60e3],
	'1w': ['1d', 8, 15 * 60e3], '1M': ['1d', 31, 60 * 60e3], '1Y': ['1w', 53, 6 * 60 * 60e3],
};
const periodCache = new Map(); // period -> { ts, changes: Map<binId, pct> }

async function periodChanges(period) {
	const spec = PERIOD_KLINES[period];
	if (!spec) return null;
	const [interval, limit, ttl] = spec;
	const hit = periodCache.get(period);
	if (hit && Date.now() - hit.ts < ttl) return hit.changes;
	const ids = CRYPTO.map((c) => c[1]);
	const results = await Promise.allSettled(ids.map(async (id) => {
		const res = await fetchTimeout(`https://api.binance.com/api/v3/klines?symbol=${id}&interval=${interval}&limit=${limit}`, { timeoutMs: 8000 });
		if (!res.ok) throw new Error('klines');
		const rows = await res.json();
		if (!Array.isArray(rows) || rows.length < 2) throw new Error('klines-short');
		const first = Number(rows[0][1]); const last = Number(rows[rows.length - 1][4]);
		if (!first) throw new Error('klines-zero');
		return [id, +(((last - first) / first) * 100).toFixed(2)];
	}));
	const changes = new Map();
	for (const r of results) if (r.status === 'fulfilled') changes.set(r.value[0], r.value[1]);
	if (!changes.size) throw new Error('klines-empty');
	periodCache.set(period, { ts: Date.now(), changes });
	return changes;
}

export default async (req, res) => {
	const type = String(req.query.type || 'crypto').toLowerCase();
	const period = PERIODS.includes(String(req.query.period)) ? String(req.query.period) : '1d';

	const tag = (cells, market) => cells.map((c) => ({ ...c, market }));
	const yahooCrypto = () => yahooCells(
		CRYPTO.map(([display, , name]) => [display, name]),
		period,
		'crypto',
	);
	let cells;
	let source = '';
	let delayed = false;
	const yahooLabel = 'yahoo finance';
	switch (type) {
		case 'crypto': {
			const binance = await cryptoLive(period);
			if (binance.length) {
				cells = tag(binance, 'crypto');
				source = 'binance';
			} else {
				// Binance DNS/geo failures are real; try the aggregated
				// CoinGecko window, then the keyless Yahoo batch.
				const gecko = await coinGeckoCells(period);
				if (gecko.length) {
					cells = tag(gecko, 'crypto');
					source = 'coingecko';
				} else {
					cells = await yahooCrypto();
					source = cells.length ? yahooLabel : '';
				}
				delayed = true;
			}
			break;
		}
		case 'forex': cells = await yahooCells(FOREX, period, 'forex'); source = yahooLabel; delayed = true; break;
		case 'commodity': cells = await yahooCells(COMMODITY, period, 'commodity'); source = yahooLabel; delayed = true; break;
		case 'sector': cells = await yahooCells(SECTOR, period, 'sector'); source = yahooLabel; delayed = true; break;
		case 'stock': cells = await yahooCells(STOCK, period, 'stock'); source = yahooLabel; delayed = true; break;
		case 'etf': cells = await yahooCells(ETF, period, 'etf'); source = yahooLabel; delayed = true; break;
		case 'all': {
			const [c, yahoo] = await Promise.all([
				cryptoLive(period),
				yahooAllCells(period),
			]);
			let cryptoCells;
			let cryptoSource;
			if (c.length) {
				cryptoCells = tag(c, 'crypto');
				cryptoSource = 'binance';
			} else {
				const gecko = await coinGeckoCells(period);
				if (gecko.length) {
					cryptoCells = tag(gecko, 'crypto');
					cryptoSource = 'coingecko';
				} else {
					cryptoCells = await yahooCrypto();
					cryptoSource = yahooLabel;
				}
			}
			cells = [...cryptoCells, ...yahoo];
			if (cryptoCells.length && yahoo.length) source = `${cryptoSource} + ${yahooLabel}`;
			else if (yahoo.length) source = yahooLabel;
			else source = cryptoCells.length ? cryptoSource : '';
			delayed = true;
			break;
		}
		default:
			return res.status(422).json({ error: 'type must be crypto, forex, commodity, sector, stock, etf or all' });
	}

	res.json({ type, period, source, delayed, cells });
};
