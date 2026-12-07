import { drawGlyphSeries, glyphWidth } from './render';
import { DEFAULT_GLYPH_SETTINGS } from './settings';

// A lightweight-charts custom series adapter. Keeping the custom series in the
// chart engine means glyphs inherit time/price scales, zoom, pan, crosshair,
// indicators, drawings, replay and fullscreen for free.
export class GlyphPaneView {
  constructor(glyphId = 'prism') {
    this._glyphId = glyphId;
    this._data = {
      bars: [],
      barSpacing: 8,
      visibleRange: null,
    };
    this._options = {
      glyphId,
      ...DEFAULT_GLYPH_SETTINGS,
      color: '#d4af37',
      upColor: '#3ddc97',
      downColor: '#ff5c7a',
      neutralColor: '#d4af37',
    };
    this._renderer = new GlyphPaneRenderer(this);
  }

  defaultOptions() {
    return {
      glyphId: this._glyphId,
      ...DEFAULT_GLYPH_SETTINGS,
      color: '#d4af37',
      upColor: '#3ddc97',
      downColor: '#ff5c7a',
      neutralColor: '#d4af37',
    };
  }

  priceValueBuilder(row) {
    if (!row) return [0];
    return [row.high, row.low, row.close]
      .filter((value) => value != null && Number.isFinite(Number(value)))
      .map(Number);
  }

  isWhitespace(row) {
    if (!row) return true;
    return [row.high, row.low, row.close]
      .some((value) => value == null || !Number.isFinite(Number(value)));
  }

  update(data, options) {
    this._data = data || this._data;
    this._options = { ...this._options, ...(options || {}) };
    this._glyphId = this._options.glyphId || this._glyphId;
  }

  renderer() {
    return this._renderer;
  }

  destroy() {
    this._data = { bars: [], barSpacing: 8, visibleRange: null };
  }
}

class GlyphPaneRenderer {
  constructor(view) {
    this._view = view;
  }

  draw(target, priceConverter, _isHovered, _hitTestData) {
    const data = this._view._data;
    const options = this._view._options;
    if (!data || !Array.isArray(data.bars) || !data.bars.length) return;
    const width = glyphWidth(data.barSpacing, options.size);
    target.useMediaCoordinateSpace(({ context }) => {
      drawGlyphSeries(context, data.bars, data.visibleRange, width, priceConverter, options);
    });
  }

  hitTest(x, y, priceConverter) {
    const data = this._view._data;
    if (!data || !Array.isArray(data.bars) || !data.bars.length) return null;
    const spacing = Math.max(1, Number(data.barSpacing) || 1);
    const width = glyphWidth(spacing, this._view._options.size);
    const from = Math.max(0, Math.floor(Number(data.visibleRange?.from) || 0) - 2);
    const to = Math.min(data.bars.length - 1, Math.ceil(Number(data.visibleRange?.to) || data.bars.length - 1) + 2);
    let nearest = null;
    for (let index = from; index <= to; index += 1) {
      const item = data.bars[index];
      const bar = item?.originalData;
      if (!bar || this._view.isWhitespace(bar)) continue;
      const xDistance = Math.abs(Number(item.x) - x);
      if (!Number.isFinite(xDistance) || xDistance > Math.max(3, spacing * 0.55)) continue;
      const highY = priceConverter(Number(bar.high));
      const lowY = priceConverter(Number(bar.low));
      if (!Number.isFinite(highY) || !Number.isFinite(lowY)) continue;
      const top = Math.min(highY, lowY) - width * 0.2;
      const bottom = Math.max(highY, lowY) + width * 0.2;
      if (y < top || y > bottom) continue;
      const distance = Math.hypot(xDistance, y < top ? top - y : y > bottom ? y - bottom : 0);
      if (!nearest || distance < nearest.distance) {
        nearest = {
          distance,
          objectId: `glyph-${bar.time}`,
          type: 'range',
          cursorStyle: 'crosshair',
          hitTestData: { time: bar.time, glyphId: bar.glyphId },
        };
      }
    }
    return nearest;
  }
}
