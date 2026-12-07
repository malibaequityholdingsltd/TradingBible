// Real economic-calendar helpers. Events come from GET /economic-calendar
// (Forex Factory weekly feed, curated admin events, Nasdaq/fallback cache).
// Nothing here generates an event, forecast or actual value.

const COUNTRY_TO_CURRENCY = {
  US: 'USD', USA: 'USD', 'UNITED STATES': 'USD',
  EU: 'EUR', EUROZONE: 'EUR', 'EURO AREA': 'EUR',
  GB: 'GBP', UK: 'GBP', 'UNITED KINGDOM': 'GBP',
  JP: 'JPY', JAPAN: 'JPY',
  CN: 'CNY', CHINA: 'CNY',
  AU: 'AUD', AUSTRALIA: 'AUD',
  CA: 'CAD', CANADA: 'CAD',
  CH: 'CHF', SWITZERLAND: 'CHF',
  NZ: 'NZD', 'NEW ZEALAND': 'NZD',
};

const FIAT = new Set(['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD', 'CNY', 'HKD', 'SGD', 'SEK', 'NOK', 'DKK', 'MXN', 'BRL', 'INR', 'KRW', 'TRY', 'ZAR']);

const USD_COMMODITIES = /^(XAU|XAG|WTI|BRENT|NATGAS|COPPER|PLATINUM|PALLADIUM|WHEAT|CORN|SOY|SUGAR|COFFEE|COCOA|COTTON|ALUM|ZINC|NICKEL|GASOLINE|HEATOIL)/;
const USD_INDICES = /^(NQ|ES|SPX|DJI|RUT|VIX)$/;
const CRYPTO = /^(BTC|ETH|BNB|XRP|SOL|ADA|DOGE|AVAX|DOT|LINK|MATIC|POL|LTC|TRX|ATOM|UNI|NEAR|APT|FIL|ICP|ETC|ARB|OP|SUI|SEI|TIA|ONDO|INJ|STX|IMX|HBAR|VET|ALGO|QNT|GRT|THETA|EGLD|RUNE|KAS|FET|RENDER|GALA|SAND|MANA|AXS|AAVE|MKR|SKY|LDO|ENA|PENDLE|JUP|PYTH|WLD|PEPE|SHIB|BONK|WIF|FLOKI|JASMY|ORDI|BLUR)/;

export function currenciesForSymbol(symbol) {
  const value = String(symbol || '').toUpperCase().trim();
  if (!value) return [];
  const pair = value.match(/^([A-Z]{3})([A-Z]{3})$/);
  if (pair && FIAT.has(pair[1]) && FIAT.has(pair[2])) return [pair[1], pair[2]];
  if (USD_COMMODITIES.test(value) || USD_INDICES.test(value) || CRYPTO.test(value)) return ['USD'];
  // The curated catalogue is dominated by US listings; a US macro print is
  // the relevant default when the instrument has no explicit currency.
  return ['USD'];
}

function eventCurrency(event) {
  const raw = String(event?.currency || event?.country || '').toUpperCase().trim();
  if (!raw) return '';
  return COUNTRY_TO_CURRENCY[raw] || raw;
}

export function eventsForSymbol(events, symbol, { limit = 8, since = Date.now() - 6 * 3600000 } = {}) {
  const wanted = new Set(currenciesForSymbol(symbol));
  return (Array.isArray(events) ? events : [])
    .filter((event) => {
      const time = Number(event?.time);
      if (!Number.isFinite(time) || time < since) return false;
      if (!wanted.size) return true;
      return wanted.has(eventCurrency(event));
    })
    .sort((a, b) => Number(a.time) - Number(b.time))
    .slice(0, limit);
}

export const IMPORTANCE_COLOR = {
  high: { dot: 'bg-red-500', text: 'text-red-400', ring: 'border-red-500/40', label: 'High' },
  medium: { dot: 'bg-orange-400', text: 'text-orange-300', ring: 'border-orange-400/40', label: 'Medium' },
  low: { dot: 'bg-yellow-400', text: 'text-yellow-300', ring: 'border-yellow-400/40', label: 'Low' },
};
