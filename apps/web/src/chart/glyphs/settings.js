import { GLYPH_DEFINITIONS, GLYPH_BY_ID } from './definitions';

const STORAGE_KEY = 'tb:glyph-settings:v1';

export const DEFAULT_GLYPH_SETTINGS = Object.freeze({
  size: 1,
  opacity: 0.92,
  lookback: 20,
  showVolume: true,
  showVolatility: true,
  showMomentum: true,
});

const perGlyphDefaults = {
  particle: { lookback: 20, showVolatility: false, showMomentum: false },
  liquidity: { lookback: 28, showVolatility: false, showMomentum: false },
  fractal: { lookback: 30, showVolume: false, showVolatility: false, showMomentum: false },
  prism: { showVolume: false, showVolatility: false, showMomentum: false },
  compression: { showMomentum: false },
};

export function defaultGlyphSettings(glyphId) {
  return { ...DEFAULT_GLYPH_SETTINGS, ...(perGlyphDefaults[String(glyphId || '')] || {}) };
}

export function normalizeGlyphSettings(glyphId, value) {
  const base = defaultGlyphSettings(glyphId);
  if (!value || typeof value !== 'object') return base;
  const size = Number(value.size);
  const opacity = Number(value.opacity);
  const lookback = Number(value.lookback);
  const flag = (key) => (value[key] === undefined ? base[key] !== false : value[key] !== false);
  return {
    ...base,
    ...value,
    size: Number.isFinite(size) ? Math.min(1.8, Math.max(0.5, size)) : base.size,
    opacity: Number.isFinite(opacity) ? Math.min(1, Math.max(0.25, opacity)) : base.opacity,
    lookback: Number.isFinite(lookback) ? Math.round(Math.min(120, Math.max(4, lookback))) : base.lookback,
    showVolume: flag('showVolume'),
    showVolatility: flag('showVolatility'),
    showMomentum: flag('showMomentum'),
  };
}

export function readGlyphSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    const next = {};
    GLYPH_DEFINITIONS.forEach((definition) => {
      if (saved[definition.id]) next[definition.id] = normalizeGlyphSettings(definition.id, saved[definition.id]);
    });
    return next;
  } catch {
    return {};
  }
}

export function writeGlyphSettings(value) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value || {}));
  } catch {
    /* storage full — keep the live chart state in memory */
  }
}

export function glyphSettingsFor(value, glyphId) {
  const id = String(glyphId || '');
  if (!GLYPH_BY_ID[id]) return defaultGlyphSettings(id);
  return normalizeGlyphSettings(id, value?.[id]);
}
