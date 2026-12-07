// TradingBible Glyph Engine — object catalogue.
//
// A glyph is a chart series object, not a decorative icon. Every glyph below
// has a documented data class and is rendered from the same OHLCV feed as the
// candlestick chart. Objects that would need transaction or order-book data
// say so explicitly and never invent it.

export const GLYPH_FAMILY = 'TradingBible Glyphs';
export const GLYPH_CHART_PREFIX = 'glyph-';

export const GLYPH_DEFINITIONS = [
  {
    id: 'prism',
    chartType: 'glyph-prism',
    name: 'TB Prism',
    shortName: 'Prism',
    purpose: 'Price structure',
    description: 'A four-facet price object. The diamond body maps open and close; the upper and lower extensions map high and low.',
    dataClass: 'OHLC',
    dataNote: 'Uses open, high, low and close. Volume is optional.',
    dimensions: ['open', 'high', 'low', 'close'],
    controls: ['size', 'opacity'],
  },
  {
    id: 'hexa',
    chartType: 'glyph-hexa',
    name: 'TB Hexa',
    shortName: 'Hexa',
    purpose: 'Multi-variable price object',
    description: 'A six-sided object whose height is the price range and whose internal sections expose volume and volatility alongside direction.',
    dataClass: 'OHLCV',
    dataNote: 'Volume and volatility sections are omitted when volume is unavailable.',
    dimensions: ['range', 'volume', 'volatility', 'direction'],
    controls: ['size', 'opacity', 'lookback', 'showVolume', 'showVolatility'],
  },
  {
    id: 'orbit',
    chartType: 'glyph-orbit',
    name: 'TB Orbit',
    shortName: 'Orbit',
    purpose: 'Range, volatility and participation',
    description: 'A circular price object. Radius maps rolling volume, ring thickness maps rolling volatility, and colour maps candle direction.',
    dataClass: 'OHLCV',
    dataNote: 'Radius requires candle volume. Ring thickness uses true-range volatility.',
    dimensions: ['close', 'volume', 'volatility', 'direction'],
    controls: ['size', 'opacity', 'lookback', 'showVolume', 'showVolatility'],
  },
  {
    id: 'wave',
    chartType: 'glyph-wave',
    name: 'TB Wave',
    shortName: 'Wave',
    purpose: 'Momentum and volatility path',
    description: 'A chronological wave whose amplitude follows range and volatility while its phase follows the open-to-close path.',
    dataClass: 'OHLCV',
    dataNote: 'The wave is derived from OHLC and rolling volatility; it does not forecast future prices.',
    dimensions: ['open', 'close', 'range', 'momentum'],
    controls: ['size', 'opacity', 'lookback', 'showVolatility', 'showMomentum'],
  },
  {
    id: 'compression',
    chartType: 'glyph-compression',
    name: 'TB Compression',
    shortName: 'Compression',
    purpose: 'Range contraction and expansion',
    description: 'An hourglass object whose waist narrows as the trading range contracts relative to its rolling baseline and widens as it expands.',
    dataClass: 'OHLCV',
    dataNote: 'Contraction is descriptive, not a guaranteed breakout signal.',
    dimensions: ['range', 'contraction', 'volatility'],
    controls: ['size', 'opacity', 'lookback', 'showVolatility'],
  },
  {
    id: 'comet',
    chartType: 'glyph-comet',
    name: 'TB Comet',
    shortName: 'Comet',
    purpose: 'Displacement and momentum',
    description: 'A directional head at the close with a tail whose length follows normalized displacement and momentum.',
    dataClass: 'OHLCV',
    dataNote: 'Tails describe past displacement only. They do not imply future direction.',
    dimensions: ['close', 'displacement', 'momentum'],
    controls: ['size', 'opacity', 'lookback', 'showMomentum'],
  },
  {
    id: 'particle',
    chartType: 'glyph-particle',
    name: 'TB Particle',
    shortName: 'Particle',
    purpose: 'Aggregated volume activity',
    description: 'Deterministic particle clusters whose density follows aggregated candle volume. Particle locations are a visual distribution, not individual trades.',
    dataClass: 'OHLCV',
    dataNote: 'This build has no transaction-level tape. Particles use aggregate candle volume only; no trades are invented.',
    dimensions: ['volume', 'range', 'direction'],
    controls: ['size', 'opacity', 'showVolume'],
  },
  {
    id: 'liquidity',
    chartType: 'glyph-liquidity',
    name: 'TB Liquidity Grid',
    shortName: 'Liquidity',
    purpose: 'Historical traded-volume profile',
    description: 'Horizontal price-level blocks built from the OHLCV volume profile. Brighter blocks mark price levels with more historical candle volume.',
    dataClass: 'OHLCV profile',
    dataNote: 'This is a historical traded-volume approximation, not live order-book depth. Resting liquidity requires a depth feed.',
    dimensions: ['price levels', 'historical volume'],
    controls: ['size', 'opacity', 'lookback', 'showVolume'],
  },
  {
    id: 'vortex',
    chartType: 'glyph-vortex',
    name: 'TB Vortex',
    shortName: 'Vortex',
    purpose: 'Volatility-adjusted momentum',
    description: 'A spiral whose rotation follows the sign of momentum and whose radius follows volatility-adjusted displacement.',
    dataClass: 'OHLCV',
    dataNote: 'Vortex is a descriptive momentum visualization, not a predictive signal.',
    dimensions: ['momentum', 'volatility', 'range'],
    controls: ['size', 'opacity', 'lookback', 'showVolatility', 'showMomentum'],
  },
  {
    id: 'fractal',
    chartType: 'glyph-fractal',
    name: 'TB Fractal',
    shortName: 'Fractal',
    purpose: 'Multi-scale swing structure',
    description: 'Branching structures connect confirmed swing highs and lows across 1x, 2x and 4x candle windows. Only confirmed pivots are drawn.',
    dataClass: 'OHLCV',
    dataNote: 'Pivots are confirmed after two right-hand candles. Unconfirmed structure is never painted.',
    dimensions: ['swing high', 'swing low', '1x / 2x / 4x structure'],
    controls: ['size', 'opacity', 'lookback'],
  },
  {
    id: 'spectrum',
    chartType: 'glyph-spectrum',
    name: 'TB Spectrum',
    shortName: 'Spectrum',
    purpose: 'Multi-dimensional market object',
    description: 'Separate facets encode range, volume, volatility and momentum. Each facet is independently normalized and can be hidden.',
    dataClass: 'OHLCV',
    dataNote: 'Facets use documented rolling windows. A facet with no volume data is marked unavailable rather than filled.',
    dimensions: ['range', 'volume', 'volatility', 'momentum'],
    controls: ['size', 'opacity', 'lookback', 'showVolume', 'showVolatility', 'showMomentum'],
  },
  {
    id: 'fusion',
    chartType: 'glyph-fusion',
    name: 'TB Fusion',
    shortName: 'Fusion',
    purpose: 'Composite market object',
    description: 'A composite price object combining a prism body, volatility orbit, momentum wave and volume bar, with a visible legend in settings.',
    dataClass: 'OHLCV',
    dataNote: 'Every dimension is listed in the legend. A missing dimension is omitted, never replaced with synthetic data.',
    dimensions: ['price', 'volume', 'volatility', 'momentum'],
    controls: ['size', 'opacity', 'lookback', 'showVolume', 'showVolatility', 'showMomentum'],
  },
];

export const GLYPH_CHART_TYPE_IDS = GLYPH_DEFINITIONS.map((definition) => definition.chartType);
export const GLYPH_ID_BY_CHART_TYPE = Object.fromEntries(GLYPH_DEFINITIONS.map((definition) => [definition.chartType, definition.id]));
export const GLYPH_CHART_TYPE_BY_ID = Object.fromEntries(GLYPH_DEFINITIONS.map((definition) => [definition.id, definition.chartType]));
export const GLYPH_BY_ID = Object.fromEntries(GLYPH_DEFINITIONS.map((definition) => [definition.id, definition]));
export const GLYPH_BY_CHART_TYPE = Object.fromEntries(GLYPH_DEFINITIONS.map((definition) => [definition.chartType, definition]));

export function isGlyphChartType(value) {
  return Boolean(GLYPH_BY_CHART_TYPE[String(value || '')]);
}

export function glyphIdFromChartType(value) {
  return GLYPH_ID_BY_CHART_TYPE[String(value || '')] || null;
}

export function glyphChartTypeFromId(value) {
  return GLYPH_CHART_TYPE_BY_ID[String(value || '')] || null;
}

export function glyphDefinition(value) {
  return GLYPH_BY_CHART_TYPE[String(value || '')] || GLYPH_BY_ID[String(value || '')] || null;
}

export const GLYPH_DATA_CLASS_LABEL = {
  OHLC: 'OHLC',
  OHLCV: 'OHLCV',
  'OHLCV profile': 'VOLUME PROFILE',
};

export function glyphDataBadge(definition) {
  return GLYPH_DATA_CLASS_LABEL[definition?.dataClass] || definition?.dataClass || 'OHLCV';
}
