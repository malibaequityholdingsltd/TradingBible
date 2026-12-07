// Canvas 2D glyph geometry. The renderer receives a price -> y converter from
// lightweight-charts, so every object is aligned to the real price scale and
// works with zoom, pan, log/percent scales and crosshair hit testing.

const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function glyphWidth(barSpacing, size = 1) {
  const spacing = Number(barSpacing);
  if (!Number.isFinite(spacing) || spacing <= 0) return 2;
  return clamp(spacing * 0.82 * (Number(size) || 1), 2, 30);
}

function hexToRgba(hex, alpha) {
  const raw = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return `rgba(212,175,55,${alpha})`;
  const value = parseInt(raw, 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

function palette(options = {}) {
  return {
    up: options.upColor || '#3ddc97',
    down: options.downColor || '#ff5c7a',
    neutral: options.neutralColor || options.lineColor || '#d4af37',
  };
}

function colorFor(bar, colors) {
  if (bar.direction === 'up') return colors.up;
  if (bar.direction === 'down') return colors.down;
  return colors.neutral;
}

function withAlpha(color, alpha) {
  return hexToRgba(color, clamp(alpha, 0, 1));
}

function finiteY(priceToY, price) {
  const value = Number(price);
  if (!Number.isFinite(value)) return null;
  const coordinate = priceToY(value);
  return Number.isFinite(coordinate) ? coordinate : null;
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function rangeGuide(ctx, x, highY, lowY, color, alpha = 0.16) {
  if (!Number.isFinite(highY) || !Number.isFinite(lowY)) return;
  ctx.strokeStyle = withAlpha(color, alpha);
  ctx.lineWidth = 0.7;
  line(ctx, x, highY, x, lowY);
}

function path(ctx, points, close = true) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(points[index][0], points[index][1]);
  }
  if (close) ctx.closePath();
}

function drawPrism(ctx, x, width, bar, priceToY, colors) {
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  const openY = finiteY(priceToY, bar.open);
  const closeY = finiteY(priceToY, bar.close);
  if ([highY, lowY, openY, closeY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const topY = Math.min(openY, closeY);
  const bottomY = Math.max(openY, closeY);
  // Candlestick engines enforce a minimum body thickness for dojis. Glyph
  // objects need the same readability floor so a diamond stays a diamond at
  // a normal object zoom instead of collapsing into a one-pixel tick.
  const bodyHeight = Math.max(Math.max(1.2, width * 0.32), bottomY - topY);
  const bodyTop = (topY + bottomY) / 2 - bodyHeight / 2;
  const bodyBottom = (topY + bottomY) / 2 + bodyHeight / 2;
  const mid = (bodyTop + bodyBottom) / 2;
  const halfW = width * 0.46;

  ctx.strokeStyle = withAlpha(color, 0.62);
  ctx.lineWidth = 1;
  line(ctx, x, highY, x, lowY);
  path(ctx, [
    [x, bodyTop],
    [x + halfW, mid],
    [x, bodyBottom],
    [x - halfW, mid],
  ]);
  ctx.fillStyle = withAlpha(color, 0.24);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, width * 0.075);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(color, 0.58);
  ctx.lineWidth = 0.8;
  line(ctx, x - halfW * 0.55, mid, x + halfW * 0.55, mid);
}

function drawHexa(ctx, x, width, bar, priceToY, colors, options) {
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  const openY = finiteY(priceToY, bar.open);
  const closeY = finiteY(priceToY, bar.close);
  if ([highY, lowY, openY, closeY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const top = Math.min(highY, lowY);
  const bottom = Math.max(highY, lowY);
  const height = Math.max(1.4, bottom - top);
  const halfW = Math.max(1, width * (0.26 + (bar.metrics?.rangeNorm || 0) * 0.22));
  const shoulder = height * 0.22;
  const points = [
    [x, top],
    [x + halfW, top + shoulder],
    [x + halfW, bottom - shoulder],
    [x, bottom],
    [x - halfW, bottom - shoulder],
    [x - halfW, top + shoulder],
  ];
  path(ctx, points);
  ctx.fillStyle = withAlpha(color, 0.20);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, width * 0.075);
  ctx.stroke();

  const openPoint = clamp(openY, top, bottom);
  const closePoint = clamp(closeY, top, bottom);
  ctx.strokeStyle = withAlpha(color, 0.75);
  ctx.lineWidth = Math.max(0.8, width * 0.06);
  line(ctx, x - halfW * 0.42, openPoint, x + halfW * 0.42, openPoint);
  line(ctx, x - halfW * 0.42, closePoint, x + halfW * 0.42, closePoint);

  if (options.showVolume && bar.hasVolume) {
    const volumeHeight = Math.max(1, height * (bar.metrics?.volumeNorm || 0) * 0.72);
    ctx.fillStyle = withAlpha(color, 0.42);
    ctx.fillRect(x + halfW * 0.54, bottom - volumeHeight, Math.max(1, width * 0.08), volumeHeight);
  }
  if (options.showVolatility) {
    const inset = 1.4 + (bar.metrics?.volatilityNorm || 0) * Math.max(1.5, width * 0.09);
    path(ctx, [
      [x, top + inset],
      [x + halfW - inset, top + shoulder],
      [x + halfW - inset, bottom - shoulder],
      [x, bottom - inset],
      [x - halfW + inset, bottom - shoulder],
      [x - halfW + inset, top + shoulder],
    ]);
    ctx.strokeStyle = withAlpha(color, 0.42);
    ctx.lineWidth = Math.max(0.7, width * 0.045);
    ctx.stroke();
  }
}

function drawOrbit(ctx, x, width, bar, priceToY, colors, options) {
  const closeY = finiteY(priceToY, bar.close);
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([closeY, highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const priceHeight = Math.max(1.4, Math.abs(lowY - highY));
  rangeGuide(ctx, x, highY, lowY, color, 0.18);
  const radius = Math.max(1.6, Math.min(width * 0.62, priceHeight * 0.42) * (0.46 + (bar.metrics?.volumeNorm || 0) * 0.54));
  ctx.beginPath();
  ctx.arc(x, closeY, radius, 0, TAU);
  ctx.fillStyle = withAlpha(color, 0.18);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, 0.86);
  ctx.lineWidth = Math.max(0.8, width * 0.065);
  ctx.stroke();

  if (options.showVolatility) {
    ctx.beginPath();
    ctx.arc(x, closeY, radius + 1.2 + (bar.metrics?.volatilityNorm || 0) * Math.max(1.6, width * 0.1), 0, TAU);
    ctx.strokeStyle = withAlpha(color, 0.40);
    ctx.lineWidth = Math.max(0.8, 1 + (bar.metrics?.volatilityNorm || 0) * 2.2);
    ctx.stroke();
  }
  if (options.showMomentum) {
    const direction = (bar.metrics?.momentumSigned || 0) >= 0 ? 1 : -1;
    const start = -Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x, closeY, radius * 0.76, start, start + direction * Math.PI * (0.7 + (bar.metrics?.momentumNorm || 0) * 1.1), direction < 0);
    ctx.strokeStyle = withAlpha(color, 0.92);
    ctx.lineWidth = Math.max(1, width * 0.065);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, closeY, Math.max(0.7, width * 0.055), 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawWave(ctx, x, width, bar, priceToY, colors, options) {
  const openY = finiteY(priceToY, bar.open);
  const closeY = finiteY(priceToY, bar.close);
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([openY, closeY, highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const topY = Math.min(highY, lowY);
  const bottomY = Math.max(highY, lowY);
  const amplitude = Math.max(width * 0.22, Math.abs(bottomY - topY) * 0.55 * (0.5 + (bar.metrics?.volatilityNorm || 0) * 0.5));
  const cycles = 1.35 + (options.showMomentum ? (bar.metrics?.momentumNorm || 0) * 0.95 : 0);
  const left = x - width * 0.52;
  const right = x + width * 0.52;
  const steps = 28;
  const waveY = (t, amplitudeScale, phase) => {
    const base = openY + (closeY - openY) * t;
    const envelope = 1 - t * 0.18;
    return clamp(base + Math.sin(t * TAU * cycles + phase) * amplitude * amplitudeScale * envelope, topY, bottomY);
  };
  const wavePoints = (amplitudeScale, phase) => {
    const points = [];
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      points.push([left + (right - left) * t, waveY(t, amplitudeScale, phase)]);
    }
    return points;
  };
  const crest = wavePoints(1, 0);
  const trough = wavePoints(0.88, Math.PI * 0.92);
  // Filled ribbon between the two phases makes the sine readable even when
  // a single hourly range is only a few pixels tall.
  ctx.beginPath();
  crest.forEach(([px, py], index) => {
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  for (let index = trough.length - 1; index >= 0; index -= 1) {
    ctx.lineTo(trough[index][0], trough[index][1]);
  }
  ctx.closePath();
  ctx.fillStyle = withAlpha(color, 0.16);
  ctx.fill();

  const drawPass = (points, alpha, lineWidth) => {
    ctx.beginPath();
    points.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = withAlpha(color, alpha);
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  };
  drawPass(trough, 0.42, Math.max(0.7, width * 0.045));
  drawPass(crest, 0.96, Math.max(1.3, width * 0.095));
  ctx.beginPath();
  ctx.arc(right, closeY, Math.max(1.2, width * 0.085), 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(left, openY, Math.max(0.8, width * 0.055), 0, TAU);
  ctx.fillStyle = withAlpha(color, 0.7);
  ctx.fill();
}

function drawCompression(ctx, x, width, bar, priceToY, colors) {
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const top = Math.min(highY, lowY);
  const bottom = Math.max(highY, lowY);
  const mid = (top + bottom) / 2;
  const outer = width * 0.48 * (0.65 + (bar.metrics?.rangeNorm || 0) * 0.45);
  const waist = Math.max(0.6, width * 0.08 + (bar.metrics?.contractionNorm || 1) * width * 0.26);
  path(ctx, [
    [x - outer, top],
    [x + outer, top],
    [x + waist, mid],
    [x + outer, bottom],
    [x - outer, bottom],
    [x - waist, mid],
  ]);
  ctx.fillStyle = withAlpha(color, 0.24);
  ctx.fill();
  ctx.strokeStyle = withAlpha(color, 0.95);
  ctx.lineWidth = Math.max(1, width * 0.08);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(color, 0.60);
  ctx.lineWidth = 0.8;
  line(ctx, x - width * 0.38, mid, x + width * 0.38, mid);
}

function drawComet(ctx, x, width, bar, priceToY, colors, options) {
  const closeY = finiteY(priceToY, bar.close);
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([closeY, highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  rangeGuide(ctx, x, highY, lowY, color, 0.16);
  const direction = bar.close >= bar.previousClose ? 1 : -1;
  const momentum = options.showMomentum ? (bar.metrics?.momentumNorm || 0) : 0;
  const tail = Math.min(width * 2.6, width * 0.7 + momentum * width * 2.0);
  const headRadius = Math.max(1.5, width * 0.24 * (0.72 + (bar.metrics?.bodyNorm || 0) * 0.65));
  const wave = Math.abs(lowY - highY) * 0.08;
  ctx.strokeStyle = withAlpha(color, 0.52);
  ctx.lineWidth = Math.max(0.8, width * 0.08);
  ctx.beginPath();
  ctx.moveTo(x - direction * tail, closeY);
  ctx.quadraticCurveTo(x - direction * tail * 0.45, closeY + wave, x, closeY);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(color, 0.30);
  ctx.lineWidth = Math.max(0.6, width * 0.04);
  line(ctx, x - direction * tail * 0.72, closeY - wave * 0.8, x, closeY);
  line(ctx, x - direction * tail * 0.52, closeY + wave, x, closeY);
  ctx.beginPath();
  ctx.arc(x, closeY, headRadius, 0, TAU);
  ctx.fillStyle = withAlpha(color, 0.72);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.7, width * 0.05);
  ctx.stroke();
}

function drawParticle(ctx, x, width, bar, priceToY, colors) {
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  const top = Math.min(highY, lowY);
  const bottom = Math.max(highY, lowY);
  rangeGuide(ctx, x, highY, lowY, color, 0.20);
  const particles = Array.isArray(bar.particles) ? bar.particles : [];
  if (!particles.length) {
    ctx.beginPath();
    ctx.arc(x, (top + bottom) / 2, Math.max(0.7, width * 0.10), 0, TAU);
    ctx.strokeStyle = withAlpha(color, 0.38);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    return;
  }
  particles.forEach((particle) => {
    const px = x + particle.u * width * 0.9;
    const py = top + particle.v * (bottom - top);
    const radius = Math.max(0.7, particle.radius * width * 0.14);
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, TAU);
    ctx.fillStyle = withAlpha(color, particle.alpha + 0.22);
    ctx.fill();
  });
}

function drawLiquidity(ctx, x, width, bar, priceToY, colors) {
  const profile = bar.liquidity;
  if (!profile) return;
  const topY = finiteY(priceToY, profile.high);
  const bottomY = finiteY(priceToY, profile.low);
  if ([topY, bottomY].some((value) => value == null)) return;
  // A volume profile is not directional trade flow. Keep it neutral instead
  // of colouring it green/red, which would imply bid/ask pressure.
  const color = colors.neutral;
  const top = Math.min(topY, bottomY);
  const bottom = Math.max(topY, bottomY);
  ctx.strokeStyle = withAlpha(color, 0.22);
  ctx.lineWidth = 0.7;
  ctx.setLineDash([1.5, 3]);
  line(ctx, x, top, x, bottom);
  ctx.setLineDash([]);
  const levelHeight = Math.max(0.9, (bottom - top) / 5);
  profile.bins.forEach((value, index) => {
    const price = profile.low + ((index + 0.5) / 5) * (profile.high - profile.low);
    const y = finiteY(priceToY, price);
    if (y == null || !(value > 0)) return;
    const blockWidth = Math.max(0.8, width * 1.25 * value);
    ctx.fillStyle = withAlpha(color, 0.10 + value * 0.46);
    ctx.fillRect(x - blockWidth / 2, y - levelHeight * 0.32, blockWidth, Math.max(0.8, levelHeight * 0.64));
  });
  ctx.strokeStyle = withAlpha(color, 0.60);
  ctx.lineWidth = 0.8;
  line(ctx, x - width * 0.06, top, x + width * 0.06, top);
  line(ctx, x - width * 0.06, bottom, x + width * 0.06, bottom);
}

function drawVortex(ctx, x, width, bar, priceToY, colors, options) {
  const closeY = finiteY(priceToY, bar.close);
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([closeY, highY, lowY].some((value) => value == null)) return;
  const color = colorFor(bar, colors);
  rangeGuide(ctx, x, highY, lowY, color, 0.16);
  const maxRadius = Math.max(2, Math.min(width * 0.82, Math.abs(lowY - highY) * 0.62));
  const direction = (options.showMomentum ? (bar.metrics?.momentumSigned || 0) : (bar.close >= bar.open ? 1 : -1)) >= 0 ? 1 : -1;
  const turns = 1.2 + (options.showMomentum ? (bar.metrics?.momentumNorm || 0) * 2.2 : 0.5);
  const steps = 24;
  ctx.beginPath();
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const angle = direction * t * turns * TAU;
    const radius = maxRadius * (0.12 + t * 0.88);
    const px = x + Math.cos(angle) * radius * 0.55;
    const py = closeY + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = withAlpha(color, 0.94);
  ctx.lineWidth = Math.max(1.1, width * 0.095 + (options.showVolatility ? (bar.metrics?.volatilityNorm || 0) * width * 0.05 : 0));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, closeY, Math.max(0.7, width * 0.055), 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawFractal(ctx, x, width, bar, priceToY, colors) {
  const color = colorFor(bar, colors);
  const trunkTop = finiteY(priceToY, bar.high);
  const trunkBottom = finiteY(priceToY, bar.low);
  if ([trunkTop, trunkBottom].some((value) => value == null)) return;
  const top = Math.min(trunkTop, trunkBottom);
  const bottom = Math.max(trunkTop, trunkBottom);
  ctx.strokeStyle = withAlpha(color, 0.66);
  ctx.lineWidth = Math.max(0.8, width * 0.06);
  line(ctx, x, top, x, bottom);
  const branches = Array.isArray(bar.branches) ? bar.branches : [];
  branches.forEach((branch, index) => {
    const branchHigh = finiteY(priceToY, branch.high);
    const branchLow = finiteY(priceToY, branch.low);
    if ([branchHigh, branchLow].some((value) => value == null)) return;
    const offset = width * (0.24 + index * 0.13);
    const yHigh = Math.min(branchHigh, branchLow);
    const yLow = Math.max(branchHigh, branchLow);
    ctx.strokeStyle = withAlpha(color, 0.44 + index * 0.16);
    ctx.lineWidth = Math.max(0.8, width * 0.06);
    line(ctx, x - offset, yLow, x, (yLow + yHigh) / 2);
    line(ctx, x, (yLow + yHigh) / 2, x + offset, yHigh);
    line(ctx, x - offset, yHigh, x + offset, yHigh);
  });
  const swingHighY = finiteY(priceToY, bar.swings?.high?.price);
  const swingLowY = finiteY(priceToY, bar.swings?.low?.price);
  if (swingHighY != null) {
    ctx.fillStyle = withAlpha(colors.up, 0.9);
    ctx.fillRect(x - width * 0.10, swingHighY - width * 0.04, width * 0.20, Math.max(0.8, width * 0.08));
  }
  if (swingLowY != null) {
    ctx.fillStyle = withAlpha(colors.down, 0.9);
    ctx.fillRect(x - width * 0.10, swingLowY - width * 0.04, width * 0.20, Math.max(0.8, width * 0.08));
  }
}

function drawSpectrum(ctx, x, width, bar, priceToY, colors, options) {
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if ([highY, lowY].some((value) => value == null)) return;
  const top = Math.min(highY, lowY);
  const bottom = Math.max(highY, lowY);
  const facets = [
    { value: bar.metrics?.rangeNorm || 0, color: colors.neutral, enabled: true },
    { value: bar.metrics?.volumeNorm || 0, color: colors.up, enabled: options.showVolume && bar.hasVolume },
    { value: bar.metrics?.volatilityNorm || 0, color: '#60a5fa', enabled: options.showVolatility },
    { value: bar.metrics?.momentumNorm || 0, color: colors.down, enabled: options.showMomentum },
  ].filter((facet) => facet.enabled);
  const bandHeight = (bottom - top) / Math.max(1, facets.length);
  facets.forEach((facet, index) => {
    const y = top + index * bandHeight;
    const facetWidth = Math.max(1.1, width * 0.76 * (0.30 + facet.value * 0.70));
    ctx.fillStyle = withAlpha(facet.color, 0.40 + facet.value * 0.48);
    ctx.fillRect(x - facetWidth / 2, y + bandHeight * 0.16, facetWidth, Math.max(0.7, bandHeight * 0.68));
  });
  ctx.strokeStyle = withAlpha(colorFor(bar, colors), 0.50);
  ctx.lineWidth = 0.8;
  line(ctx, x - width * 0.50, top, x, lowY);
  line(ctx, x, lowY, x + width * 0.50, top);
  line(ctx, x - width * 0.50, top, x + width * 0.50, top);
}

function drawFusion(ctx, x, width, bar, priceToY, colors, options) {
  drawPrism(ctx, x, width * 0.82, bar, priceToY, colors);
  const closeY = finiteY(priceToY, bar.close);
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if (closeY == null) return;
  const color = colorFor(bar, colors);
  rangeGuide(ctx, x, highY, lowY, color, 0.20);
  const radius = Math.max(2.2, Math.min(width * 0.66, Math.abs(lowY - highY) * 0.56) * (0.46 + (bar.metrics?.volumeNorm || 0) * 0.54));
  if (options.showVolatility) {
    ctx.beginPath();
    ctx.arc(x, closeY, radius, 0, TAU);
    ctx.strokeStyle = withAlpha('#60a5fa', 0.9);
    ctx.lineWidth = Math.max(1, width * 0.075);
    ctx.stroke();
  }
  if (options.showMomentum) {
    const direction = (bar.metrics?.momentumSigned || 0) >= 0 ? 1 : -1;
    const start = -Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x, closeY, radius * 0.72, start, start + direction * Math.PI * (0.8 + (bar.metrics?.momentumNorm || 0) * 0.9), direction < 0);
    ctx.strokeStyle = withAlpha(colors.down, 0.9);
    ctx.lineWidth = Math.max(0.8, width * 0.05);
    ctx.stroke();
  }
  if (options.showVolume && bar.hasVolume) {
    const volumeHeight = Math.max(1, Math.abs(lowY - highY) * (bar.metrics?.volumeNorm || 0) * 0.36);
    ctx.fillStyle = withAlpha(colors.up, 0.48);
    ctx.fillRect(x + width * 0.42, lowY - volumeHeight, Math.max(1, width * 0.08), volumeHeight);
  }
  ctx.strokeStyle = withAlpha(color, 0.55);
  ctx.lineWidth = 0.7;
  line(ctx, x - width * 0.40, finiteY(priceToY, bar.open) ?? closeY, x + width * 0.40, finiteY(priceToY, bar.close) ?? closeY);
}

export function drawGlyph(ctx, bar, x, width, priceToY, options = {}) {
  if (!ctx || !bar || typeof priceToY !== 'function') return;
  const highY = finiteY(priceToY, bar.high);
  const lowY = finiteY(priceToY, bar.low);
  if (highY == null || lowY == null) return;
  const colors = palette(options);
  if (width <= 1.3) {
    ctx.strokeStyle = withAlpha(colorFor(bar, colors), 0.8);
    ctx.lineWidth = Math.max(0.7, width);
    line(ctx, x, highY, x, lowY);
    return;
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = clamp(Number(options.opacity) || 0.92, 0.25, 1);
  switch (bar.glyphId) {
    case 'prism':
      drawPrism(ctx, x, width, bar, priceToY, colors);
      break;
    case 'hexa':
      drawHexa(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'orbit':
      drawOrbit(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'wave':
      drawWave(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'compression':
      drawCompression(ctx, x, width, bar, priceToY, colors);
      break;
    case 'comet':
      drawComet(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'particle':
      drawParticle(ctx, x, width, bar, priceToY, colors);
      break;
    case 'liquidity':
      drawLiquidity(ctx, x, width, bar, priceToY, colors);
      break;
    case 'vortex':
      drawVortex(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'fractal':
      drawFractal(ctx, x, width, bar, priceToY, colors);
      break;
    case 'spectrum':
      drawSpectrum(ctx, x, width, bar, priceToY, colors, options);
      break;
    case 'fusion':
      drawFusion(ctx, x, width, bar, priceToY, colors, options);
      break;
    default:
      drawPrism(ctx, x, width, bar, priceToY, colors);
      break;
  }
  ctx.restore();
}

function drawFractalStructure(ctx, bars, from, to, priceToY, colors) {
  ctx.save();
  ctx.setLineDash([2, 3]);
  ctx.lineWidth = 1;
  let previousHigh = null;
  let previousLow = null;
  for (let index = from; index <= to; index += 1) {
    const item = bars[index];
    const bar = item?.originalData;
    if (!bar) continue;
    const x = item.x;
    const highPrice = bar.swings?.high?.price;
    const lowPrice = bar.swings?.low?.price;
    if (highPrice != null && previousHigh != null) {
      const y1 = finiteY(priceToY, previousHigh.price);
      const y2 = finiteY(priceToY, highPrice);
      if (y1 != null && y2 != null) {
        ctx.strokeStyle = withAlpha(colors.up, 0.32);
        line(ctx, previousHigh.x, y1, x, y2);
      }
    }
    if (lowPrice != null && previousLow != null) {
      const y1 = finiteY(priceToY, previousLow.price);
      const y2 = finiteY(priceToY, lowPrice);
      if (y1 != null && y2 != null) {
        ctx.strokeStyle = withAlpha(colors.down, 0.32);
        line(ctx, previousLow.x, y1, x, y2);
      }
    }
    if (highPrice != null) previousHigh = { price: highPrice, x };
    if (lowPrice != null) previousLow = { price: lowPrice, x };
  }
  ctx.restore();
}

export function drawGlyphSeries(ctx, bars, visibleRange, width, priceToY, options = {}) {
  if (!Array.isArray(bars) || !bars.length || typeof priceToY !== 'function') return 0;
  const from = Math.max(0, Math.floor(Number(visibleRange?.from) || 0) - 2);
  const to = Math.min(bars.length - 1, Math.ceil(Number(visibleRange?.to) || bars.length - 1) + 2);
  if (options.glyphId === 'fractal') {
    drawFractalStructure(ctx, bars, from, to, priceToY, palette(options));
  }
  let drawn = 0;
  for (let index = from; index <= to; index += 1) {
    const bar = bars[index];
    if (!bar || bar.isWhitespace) continue;
    drawGlyph(ctx, bar.originalData, bar.x, width, priceToY, options);
    drawn += 1;
  }
  return drawn;
}
