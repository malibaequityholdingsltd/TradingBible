import React from 'react';
import { Gem, Info, RotateCcw } from 'lucide-react';
import { glyphDataBadge } from './definitions';

const TOGGLES = [
  { key: 'showVolume', label: 'Volume', color: '#3ddc97', note: 'Object size or internal section' },
  { key: 'showVolatility', label: 'Volatility', color: '#60a5fa', note: 'Rolling true-range window' },
  { key: 'showMomentum', label: 'Momentum', color: '#ff5c7a', note: 'Close-to-close lookback' },
];

function RangeRow({ label, hint, value, min, max, step, suffix, onChange }) {
  return (
    <label className="block rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
      <span className="flex items-center justify-between gap-2 text-xs text-[#f5f5f7]">
        <span>{label}</span>
        <span className="font-mono text-[10px] text-[#d4af37]">{value}{suffix}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1.5 w-full accent-[#d4af37]"
      />
      {hint ? <span className="mt-0.5 block text-[9px] leading-relaxed text-[#636366]">{hint}</span> : null}
    </label>
  );
}

function ToggleRow({ label, hint, checked, color, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-xs text-[#f5f5f7]">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {label}
        </span>
        <span className="mt-0.5 block text-[9px] leading-relaxed text-[#636366]">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-[#d4af37]' : 'bg-white/10'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}

export default function GlyphSettings({ definition, settings, onChange, onReset, onBrowse }) {
  if (!definition) return null;
  const controls = new Set(definition.controls || []);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#d4af37]">
            <Gem className="h-3.5 w-3.5" /> {definition.name}
          </div>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#8e8e93]">{definition.description}</p>
        </div>
        <button type="button" onClick={onBrowse} className="shrink-0 rounded-lg border border-[#d4af37]/25 px-2 py-1 text-[9px] font-bold text-[#d4af37] hover:bg-[#d4af37]/10">
          Browse all 12
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span className="rounded bg-[#d4af37]/12 px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#d4af37]">{glyphDataBadge(definition)}</span>
        {definition.dimensions.map((dimension) => (
          <span key={dimension} className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[8px] font-semibold text-[#c7c7cc]">{dimension}</span>
        ))}
      </div>

      <div className="flex gap-2 rounded-lg border border-[#60a5fa]/20 bg-[#60a5fa]/[0.045] px-2.5 py-2 text-[9px] leading-relaxed text-[#9fb8d8]">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#60a5fa]" />
        <span>{definition.dataNote}</span>
      </div>

      <RangeRow label="Object size" value={Number(settings.size).toFixed(2)} min="0.5" max="1.8" step="0.05" onChange={(value) => onChange({ size: value })} />
      <RangeRow label="Transparency" value={`${Math.round(Number(settings.opacity) * 100)}%`} min="0.25" max="1" step="0.05" onChange={(value) => onChange({ opacity: value })} />
      {controls.has('lookback') ? (
        <RangeRow label="Rolling lookback" hint="Only candles up to and including the current bar are used." value={settings.lookback} suffix=" bars" min="4" max="120" step="1" onChange={(value) => onChange({ lookback: value })} />
      ) : null}

      {TOGGLES.filter((item) => controls.has(item.key)).map((item) => (
        <ToggleRow
          key={item.key}
          label={item.label}
          hint={item.note}
          color={item.color}
          checked={settings[item.key] !== false}
          onChange={(value) => onChange({ [item.key]: value })}
        />
      ))}

      {(definition.id === 'spectrum' || definition.id === 'fusion') ? (
        <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Object legend</p>
          <div className="mt-1 grid grid-cols-2 gap-1 text-[9px] text-[#c7c7cc]">
            <span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#d4af37]" />Range</span>
            <span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#3ddc97]" />Volume</span>
            <span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#60a5fa]" />Volatility</span>
            <span><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#ff5c7a]" />Momentum</span>
          </div>
        </div>
      ) : null}

      <button type="button" onClick={onReset} className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#c7c7cc] hover:text-[#f5f5f7]">
        <RotateCcw className="h-3.5 w-3.5" /> Reset {definition.shortName} settings
      </button>
    </div>
  );
}
