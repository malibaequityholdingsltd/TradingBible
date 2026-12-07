# TradingBible Glyph Engine

## Overview

The Glyph Engine is a proprietary chart-object layer inside the existing
TradingBible terminal. It is implemented as a `lightweight-charts` custom
series, so glyphs use the same time scale, price scale, zoom, pan, crosshair,
indicators, drawings, replay state, saved viewport, export and fullscreen shell
as candlesticks.

The engine does not replace the chart library or the terminal. It adds a
`TradingBible Glyphs` catalogue of twelve objects and falls back to classic
candlesticks, bars, line, area and baseline charts.

## Product surface

- Chart type selector: `TradingBible Glyphs` group with all 12 objects.
- Glyph studio: searchable selector with a live SVG preview, purpose, data
  class, dimensions and settings.
- Per-object settings: size, opacity, rolling lookback, and volume, volatility
  and momentum dimensions where the object supports them.
- Return to candlesticks from the studio, the native chart selector or the
  settings panel.
- Active glyph is labelled in the chart legend with its data class and a
  `VOLUME UNAVAILABLE` state when the feed returns no usable volume.
- Glyph view defaults to a 56-bar object window (40 bars for Wave) so the
  geometry stays readable; zooming out still renders all available history.
- On phones the Glyph studio and Chart settings are available from the
  chart toolbar, and the studio keeps the classic-chart footer.
- Settings are persisted in `localStorage` under `tb:glyph-settings:v1`.

## Objects and encodings

| Object | Encoding | Data class |
| --- | --- | --- |
| TB Prism | Diamond body = open/close; upper and lower extensions = high/low | OHLC |
| TB Hexa | Six-sided range object; internal sections = volume and volatility | OHLCV |
| TB Orbit | Radius = rolling volume; ring thickness = rolling volatility; colour = direction | OHLCV |
| TB Wave | Chronological open-to-close path; amplitude = range/volatility; cycles = momentum | OHLCV |
| TB Compression | Hourglass waist = range contraction relative to prior rolling range | OHLCV |
| TB Comet | Head = close; tail length = normalized displacement/momentum | OHLCV |
| TB Particle | Deterministic particle density = aggregated candle volume | OHLCV |
| TB Liquidity Grid | Horizontal price-level blocks = historical OHLCV volume profile | OHLCV profile |
| TB Vortex | Spiral direction = momentum sign; radius/width = volatility-adjusted momentum | OHLCV |
| TB Fractal | Branches = 1x, 2x and 4x candle structure; markers = confirmed swing pivots | OHLCV |
| TB Spectrum | Four independent facets = range, volume, volatility, momentum | OHLCV |
| TB Fusion | Composite prism + volatility orbit + momentum arc + volume bar | OHLCV |

## Causal mathematics

All calculations live in `apps/web/src/chart/glyphs/math.js` and use only the
current candle and earlier candles:

- True range and ATR use the previous close only.
- Rolling normalization uses a configurable lookback window ending at the
  current bar.
- Momentum uses `close[i] / close[i - lookback] - 1`.
- Displacement uses `close[i] - close[i - 1]`.
- Contraction compares the current range with the average range of the
  preceding window.
- Swing highs and lows are confirmed after two right-hand candles. A pivot is
  never exposed before its confirmation index.
- Missing or zero volume gives `volumeNorm = 0` and `hasVolume = false`; no
  synthetic volume is created.
- Zero denominators return 0 (or a neutral value) rather than `NaN` or
  `Infinity`.
- Values are clamped to documented ranges before rendering.

The test suite verifies that appending a future candle does not change any
metric for an earlier bar.

## Data honesty

The terminal exposes the feed's real source and delay state elsewhere in the
chart legend and status line. The Glyph Engine does not change that state and
does not claim real-time data.

Two objects require data that OHLCV cannot provide:

- **TB Particle** uses aggregate candle volume to size deterministic particle
  clusters. The UI states that no transaction tape is present and that the
  particles are not individual trades.
- **TB Liquidity Grid** uses a historical OHLCV volume profile (each candle's
  volume spread uniformly across its own high-low range). The UI states that
  this is not order-book depth and that resting liquidity requires a depth
  feed.

No order-book, bid/ask volume or trade-level data is manufactured from OHLCV.

## Rendering

- `GlyphPaneView.js` is the custom-series adapter.
- `render.js` contains Canvas 2D geometry and a shared price-to-y mapping.
- `priceValueBuilder()` returns high, low and close, so the library's automatic
  price scale includes the actual traded range.
- Visible-range culling avoids drawing off-screen objects.
- Very small bar spacing falls back to a one-pixel range mark instead of
  drawing unreadable geometry.
- Device pixel ratio and retina scaling are handled by the chart's media
  coordinate space.
- Hover/crosshair data comes from the custom series; a bounded hit test
  returns the nearest visible glyph object.
- Cached feeds can be a few bars older than the live series after a symbol or
  timeframe switch. The data adapter replaces the series instead of calling
  `update()` with an older tail, which would otherwise unmount the chart.
- Candle requests are keyed to their symbol and timeframe; a late response for
  a previous instrument is ignored so it cannot paint one market under another
  market's label.

## Settings and persistence

Defaults are in `settings.js`. Settings are stored per glyph ID, so switching
from Prism to Vortex does not overwrite either object's preferences. The
settings panel documents object-specific data requirements and lists the
dimension legend for Spectrum and Fusion.

## Integration

- `TradingBibleChart.jsx` creates `GlyphPaneView` when the selected chart type
  is a glyph, feeds it `buildGlyphData()` and applies live settings in place.
- `FocusChrome.jsx` exposes the glyph catalogue in the fullscreen terminal
  chart selector.
- `premiumStore.js` accepts glyph chart types when restoring a saved workspace.
- Classic chart types (including hollow candles), drawings, indicators,
  replay, compare, snapshots and viewport persistence are unchanged.

## Tests

`apps/web/src/chart/glyphs/math.test.js` covers:

- causal math and no future leakage;
- all 12 objects producing finite OHLC/metrics;
- zero-volume handling;
- swing confirmation timing;
- bounded liquidity-profile bins;
- deterministic particle geometry;
- empty and invalid input;
- rendering all 12 objects with a mock Canvas context;
- price-scale values and glyph width bounds.

Run:

```bash
cd apps/web
npm test -- --run src/chart/glyphs/math.test.js
```

or the repository's normal `npm run test` / `npm run verify`.

## Known limitations / next work

- No transaction-level or order-book feed is connected. Particle and
  Liquidity Grid therefore remain explicitly aggregate/volume-profile objects.
- TB Fractal currently uses causal 1x/2x/4x aggregation and confirmed pivots.
  A future release can add user-selected higher timeframes once a multi-
  timeframe feed contract is agreed.
- WebGL acceleration is not implemented; Canvas 2D is used for the current
  dataset sizes.
- Historical render determinism is covered by the causal math tests; visual
  regression screenshots should be added to the release checklist.
- Glyph objects intentionally do not include a predictive claim. Compression,
  Vortex and Comet are descriptive visualizations.
