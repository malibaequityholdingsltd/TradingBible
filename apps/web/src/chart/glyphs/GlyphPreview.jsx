import React from 'react';

const UP = '#3ddc97';
const DOWN = '#ff5c7a';
const GOLD = '#d4af37';
const BLUE = '#60a5fa';

const SAMPLE = [
  { x: 20, o: 37, c: 29, h: 24, l: 43, color: UP },
  { x: 44, o: 30, c: 34, h: 25, l: 40, color: DOWN },
  { x: 68, o: 35, c: 27, h: 22, l: 41, color: UP },
  { x: 92, o: 28, c: 32, h: 23, l: 38, color: DOWN },
];

function PrismPreview() {
  return SAMPLE.map((bar) => {
    const mid = (bar.o + bar.c) / 2;
    return (
      <g key={bar.x}>
        <line x1={bar.x} x2={bar.x} y1={bar.h} y2={bar.l} stroke={bar.color} strokeOpacity="0.55" />
        <polygon
          points={`${bar.x},${bar.o} ${bar.x + 5},${mid} ${bar.x},${bar.c} ${bar.x - 5},${mid}`}
          fill={bar.color}
          fillOpacity="0.24"
          stroke={bar.color}
        />
      </g>
    );
  });
}

function HexaPreview() {
  return SAMPLE.map((bar) => {
    const h = bar.l - bar.h;
    const w = 7;
    const points = [
      `${bar.x},${bar.h}`,
      `${bar.x + w},${bar.h + h * 0.22}`,
      `${bar.x + w},${bar.l - h * 0.22}`,
      `${bar.x},${bar.l}`,
      `${bar.x - w},${bar.l - h * 0.22}`,
      `${bar.x - w},${bar.h + h * 0.22}`,
    ].join(' ');
    return <polygon key={bar.x} points={points} fill={bar.color} fillOpacity="0.18" stroke={bar.color} />;
  });
}

function OrbitPreview() {
  return SAMPLE.map((bar, index) => (
    <g key={bar.x}>
      <circle cx={bar.x} cy={bar.c} r={5 + index * 0.8} fill={bar.color} fillOpacity="0.16" stroke={bar.color} />
      <circle cx={bar.x} cy={bar.c} r={9 + index} fill="none" stroke={bar.color} strokeOpacity="0.35" />
      <circle cx={bar.x} cy={bar.c} r="1.2" fill={bar.color} />
    </g>
  ));
}

function WavePreview() {
  return (
    <>
      <path d="M6 32 C14 18, 22 44, 30 30 S46 18, 54 34 S70 46, 78 28 S96 18, 106 30" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <circle cx="106" cy="30" r="2.2" fill={GOLD} />
    </>
  );
}

function CompressionPreview() {
  return SAMPLE.map((bar, index) => {
    const outer = 6 + index;
    const waist = 1.2 + (3 - index) * 0.9;
    return (
      <g key={bar.x}>
        <polygon
          points={`${bar.x - outer},${bar.h} ${bar.x + outer},${bar.h} ${bar.x + waist},32 ${bar.x + outer},${bar.l} ${bar.x - outer},${bar.l} ${bar.x - waist},32`}
          fill={bar.color}
          fillOpacity="0.16"
          stroke={bar.color}
        />
        <line x1={bar.x - outer * 0.7} x2={bar.x + outer * 0.7} y1="32" y2="32" stroke={bar.color} strokeOpacity="0.6" />
      </g>
    );
  });
}

function CometPreview() {
  return SAMPLE.map((bar, index) => (
    <g key={bar.x}>
      <path d={`M${bar.x - 10 - index * 2} ${bar.c} Q${bar.x - 4} ${bar.c + 3}, ${bar.x} ${bar.c}`} fill="none" stroke={bar.color} strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx={bar.x} cy={bar.c} r={3 + index * 0.4} fill={bar.color} fillOpacity="0.7" stroke={bar.color} />
    </g>
  ));
}

function ParticlePreview() {
  const dots = [
    [18, 28, 1.4], [23, 35, 0.9], [27, 24, 1.1], [32, 40, 0.8], [39, 30, 1.3],
    [45, 44, 0.7], [49, 22, 1.0], [55, 34, 1.2], [63, 27, 0.8], [69, 39, 1.3],
    [74, 24, 0.9], [81, 33, 1.1], [88, 43, 0.8], [94, 28, 1.2], [101, 36, 0.9],
  ];
  return dots.map(([cx, cy, r], index) => (
    <circle key={index} cx={cx} cy={cy} r={r} fill={index % 3 === 0 ? GOLD : UP} fillOpacity="0.8" />
  ));
}

function LiquidityPreview() {
  return SAMPLE.map((bar, index) => (
    <g key={bar.x}>
      {[0, 1, 2, 3, 4].map((level) => {
        const y = 18 + level * 7;
        const w = 7 + ((index + level) % 3) * 4;
        return <rect key={level} x={bar.x - w / 2} y={y} width={w} height="2" rx="1" fill={level % 2 ? BLUE : GOLD} fillOpacity={0.25 + level * 0.1} />;
      })}
      <line x1={bar.x} x2={bar.x} y1="16" y2="49" stroke={GOLD} strokeOpacity="0.3" strokeDasharray="2 2" />
    </g>
  ));
}

function VortexPreview() {
  return SAMPLE.map((bar, index) => (
    <path
      key={bar.x}
      d={`M${bar.x} ${bar.c} c${8 + index * 2} -8, ${-10 - index * 2} -14, ${2} -17 c${9 + index} -3, ${9 + index} 12, ${-1} 13`}
      fill="none"
      stroke={index % 2 ? DOWN : BLUE}
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  ));
}

function FractalPreview() {
  return (
    <>
      {SAMPLE.map((bar, index) => (
        <g key={bar.x}>
          <line x1={bar.x} x2={bar.x} y1={bar.h} y2={bar.l} stroke={bar.color} strokeOpacity="0.55" />
          <path d={`M${bar.x - 5 - index} ${bar.l - 4} L${bar.x} ${(bar.h + bar.l) / 2} L${bar.x + 5 + index} ${bar.h + 3}`} fill="none" stroke={bar.color} strokeOpacity="0.7" />
          <rect x={bar.x - 2} y={bar.h - 1} width="4" height="2" fill={UP} />
          <rect x={bar.x - 2} y={bar.l - 1} width="4" height="2" fill={DOWN} />
        </g>
      ))}
      <path d="M8 44 L28 22 L48 40 L68 18 L88 42 L106 24" fill="none" stroke={GOLD} strokeOpacity="0.3" strokeDasharray="2 3" />
    </>
  );
}

function SpectrumPreview() {
  const colors = [GOLD, UP, BLUE, DOWN];
  return SAMPLE.map((bar) => (
    <g key={bar.x}>
      {colors.map((color, index) => {
        const width = 5 + ((bar.x + index * 3) % 8);
        return <rect key={color} x={bar.x - width / 2} y={18 + index * 7} width={width} height="4" rx="1" fill={color} fillOpacity={0.35 + index * 0.12} />;
      })}
      <line x1={bar.x - 5} x2={bar.x + 5} y1="17" y2="17" stroke={bar.color} strokeOpacity="0.5" />
    </g>
  ));
}

function FusionPreview() {
  return SAMPLE.map((bar, index) => (
    <g key={bar.x}>
      <line x1={bar.x} x2={bar.x} y1={bar.h} y2={bar.l} stroke={bar.color} strokeOpacity="0.4" />
      <polygon points={`${bar.x},${bar.o} ${bar.x + 4},${(bar.o + bar.c) / 2} ${bar.x},${bar.c} ${bar.x - 4},${(bar.o + bar.c) / 2}`} fill={bar.color} fillOpacity="0.2" stroke={bar.color} />
      <circle cx={bar.x} cy={bar.c} r={7 + index} fill="none" stroke={BLUE} strokeOpacity="0.5" />
      <rect x={bar.x + 5} y={bar.l - 5 - index} width="2" height={5 + index} fill={UP} fillOpacity="0.6" />
    </g>
  ));
}

const PREVIEWS = {
  prism: PrismPreview,
  hexa: HexaPreview,
  orbit: OrbitPreview,
  wave: WavePreview,
  compression: CompressionPreview,
  comet: CometPreview,
  particle: ParticlePreview,
  liquidity: LiquidityPreview,
  vortex: VortexPreview,
  fractal: FractalPreview,
  spectrum: SpectrumPreview,
  fusion: FusionPreview,
};

export default function GlyphPreview({ glyphId, className = '' }) {
  const Preview = PREVIEWS[glyphId] || PrismPreview;
  return (
    <svg
      viewBox="0 0 112 64"
      role="img"
      aria-label={`${glyphId || 'glyph'} preview`}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Preview />
    </svg>
  );
}
