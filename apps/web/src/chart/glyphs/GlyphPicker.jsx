import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, Gem, Search, X } from 'lucide-react';
import GlyphPreview from './GlyphPreview';
import { GLYPH_DEFINITIONS, GLYPH_FAMILY, glyphDataBadge } from './definitions';

const CLASSIC_TYPES = [
  { id: 'candle', label: 'Candles' },
  { id: 'hollow', label: 'Hollow' },
  { id: 'bar', label: 'Bars' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'baseline', label: 'Baseline' },
];

export default function GlyphPicker({ open, activeType, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return GLYPH_DEFINITIONS;
    return GLYPH_DEFINITIONS.filter((definition) => (
      `${definition.name} ${definition.shortName} ${definition.purpose} ${definition.dataClass} ${definition.description}`
        .toLowerCase()
        .includes(needle)
    ));
  }, [query]);

  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto bg-black/75 p-3 pt-10 backdrop-blur-sm sm:p-6 sm:pt-14"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="TradingBible Glyphs selector"
        className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-[#0c0c11] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex flex-wrap items-start justify-between gap-3 border-b border-white/8 px-4 py-3 pr-12 sm:px-5 sm:pr-12">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#d4af37]">
              <Gem className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em]">{GLYPH_FAMILY}</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#f5f5f7]">A different way to read the market</h2>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-[#8e8e93]">
              Twelve price objects built on the same OHLCV feed as the rest of the terminal.
              Objects never invent order-book or transaction data.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close glyph selector" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#8e8e93] hover:text-[#f5f5f7]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5 sm:px-5">
          <div className="relative min-w-[190px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#636366]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search glyphs by purpose or data class"
              aria-label="Search glyphs"
              className="h-8 w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] pl-8 pr-3 text-[11px] text-[#f5f5f7] outline-none placeholder:text-[#636366] focus:border-[#d4af37]/45"
            />
          </div>
          <button
            type="button"
            onClick={() => onSelect('candle')}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[10px] font-semibold text-[#c7c7cc] hover:border-[#d4af37]/40 hover:text-[#f5f5f7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to candlesticks
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-3 sm:p-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((definition) => {
              const active = activeType === definition.chartType;
              return (
                <button
                  key={definition.id}
                  type="button"
                  onClick={() => onSelect(definition.chartType)}
                  aria-pressed={active}
                  title={definition.dataNote}
                  className={`group relative grid min-h-[132px] grid-cols-[92px_minmax(0,1fr)] gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#d4af37]/60 bg-[#d4af37]/10'
                      : 'border-white/8 bg-white/[0.018] hover:border-[#d4af37]/35 hover:bg-[#d4af37]/[0.045]'
                  }`}
                >
                  <div className="grid place-items-center rounded-lg border border-white/6 bg-black/30 p-1.5">
                    <GlyphPreview glyphId={definition.id} className="h-full w-full" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] font-bold text-[#f5f5f7]">{definition.name}</span>
                      {active ? <Check className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" /> : null}
                    </div>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#d4af37]">{definition.purpose}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[#8e8e93]">{definition.description}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#c7c7cc]">{glyphDataBadge(definition)}</span>
                      {definition.dimensions.slice(0, 3).map((dimension) => (
                        <span key={dimension} className="rounded bg-[#d4af37]/10 px-1.5 py-0.5 text-[8px] font-semibold text-[#d4af37]/90">{dimension}</span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {!filtered.length ? (
            <p className="py-10 text-center text-xs text-[#8e8e93]">No glyphs match “{query}”.</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/8 px-4 py-2.5 text-[9px] text-[#636366] sm:px-5">
          <span className="mr-1 font-bold uppercase tracking-[0.12em] text-[#8e8e93]">Classic charts</span>
          {CLASSIC_TYPES.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() => onSelect(type.id)}
              className={`rounded-md border px-2 py-1 font-semibold transition ${activeType === type.id ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]' : 'border-white/8 text-[#8e8e93] hover:border-[#d4af37]/30 hover:text-[#f5f5f7]'}`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
