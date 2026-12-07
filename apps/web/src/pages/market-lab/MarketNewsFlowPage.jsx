import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, ExternalLink, RefreshCw, Search } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, Pill, SearchInput, Segmented, Select, SourceLine, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import { loadLocal, relativeTime, saveLocal } from '@/lib/marketLab';

const CATEGORIES = [
  { id: 'markets', label: 'Markets' },
  { id: 'tech', label: 'Tech' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'commodities', label: 'Commodities' },
  { id: 'forex', label: 'Forex' },
  { id: 'rates', label: 'Rates' },
];

const SAVED_KEY = 'tb_marketlab_saved_stories_v1';

export default function MarketNewsFlowPage() {
  const [category, setCategory] = useState('markets');
  const [items, setItems] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [source, setSource] = useState('');
  const [delayed, setDelayed] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [symbol, setSymbol] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [saved, setSaved] = useState(() => loadLocal(SAVED_KEY, []));
  const [custom, setCustom] = useState('');

  useEffect(() => { saveLocal(SAVED_KEY, saved); }, [saved]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const customSymbols = custom.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean).join(',');
      const res = await apiServerClient.fetch(`/news-flow?category=${encodeURIComponent(category)}${customSymbols ? `&symbols=${encodeURIComponent(customSymbols)}` : ''}`);
      const json = await res.json();
      setItems(Array.isArray(json.items) ? json.items : []);
      setSymbols(Array.isArray(json.symbols) ? json.symbols : []);
      setSource(json.source || '');
      setDelayed(json.delayed !== false);
      if (!json.available) setError(json.reason || 'The news feed is unavailable.');
    } catch (err) {
      setItems([]);
      setError(String(err?.message || 'Could not reach the news feed.'));
    } finally {
      setLoading(false);
    }
  }, [category, custom]);

  useEffect(() => { load(); }, [load]);

  const sources = useMemo(() => [...new Set(items.map((item) => item.source).filter(Boolean))].sort(), [items]);
  const availableSymbols = useMemo(() => [...new Set(items.map((item) => item.symbol).filter(Boolean))].sort(), [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (symbol !== 'all' && item.symbol !== symbol) return false;
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (q && !`${item.title} ${item.source} ${item.symbol}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, symbol, sourceFilter]);

  const toggleSaved = (item) => {
    setSaved((prev) => {
      if (prev.some((entry) => entry.link === item.link)) return prev.filter((entry) => entry.link !== item.link);
      return [{ ...item, savedAt: new Date().toISOString() }, ...prev].slice(0, 200);
    });
  };
  const isSaved = (item) => saved.some((entry) => entry.link === item.link);

  return (
    <MarketLabShell
      title="News flow"
      description="A single, source-labelled headline stream across indices, mega-cap tech, crypto, commodities, FX and rates. Headlines are pulled from Yahoo Finance RSS and deduplicated."
      status={source ? `${source} · ${items.length} items` : undefined}
      actions={
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 lg:grid-cols-[1fr_300px]">
          <div className="grid gap-3">
            <Panel padded={false}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
                <Segmented options={CATEGORIES} value={category} onChange={setCategory} ariaLabel="News category" />
                <SourceLine source={source} delayed={delayed} count={filtered.length} />
              </div>
              <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ex-faint)]" />
                  <SearchInput value={query} onChange={setQuery} placeholder="Search headlines…" />
                </div>
                <Select value={symbol} onChange={setSymbol} ariaLabel="Symbol" options={[{ id: 'all', label: 'All symbols' }, ...availableSymbols.map((s) => ({ id: s, label: s }))]} />
                <Select value={sourceFilter} onChange={setSourceFilter} ariaLabel="Source" options={[{ id: 'all', label: 'All sources' }, ...sources.map((s) => ({ id: s, label: s }))]} />
                <div className="ml-auto flex min-w-[220px] items-center gap-1.5">
                  <input
                    value={custom}
                    onChange={(event) => setCustom(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') load(); }}
                    placeholder="Custom symbols: AAPL,NVDA"
                    className="min-h-[34px] w-full rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 font-mono text-[10px] text-[var(--ex-text)] outline-none placeholder:text-[var(--ex-faint)]"
                  />
                  <button onClick={load} className="rounded-lg border border-[var(--ex-line)] px-2.5 py-2 text-[10px] font-semibold text-[var(--ex-text-2)]">Go</button>
                </div>
              </div>

              {loading ? (
                <Loading label="Loading headline flow…" />
              ) : error && !items.length ? (
                <div className="p-3.5"><Unavailable reason={error} onRetry={load} /></div>
              ) : (
                <div className="divide-y divide-[var(--ex-line)]">
                  {filtered.map((item) => (
                    <article key={item.link || item.id} className="group flex gap-3 px-3.5 py-3 hover:bg-[var(--ex-panel-2)]/60">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill tone="gold">{item.symbol}</Pill>
                          <span className="text-[10px] text-[var(--ex-muted)]">{item.source || 'Yahoo Finance'}</span>
                          <span className="text-[10px] text-[var(--ex-faint)]">·</span>
                          <span className="text-[10px] text-[var(--ex-faint)]">{relativeTime(item.publishedAt)}</span>
                        </div>
                        <a href={item.link} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-semibold leading-snug text-[var(--ex-text)] hover:text-[var(--ex-accent)]">
                          {item.title}
                          <ExternalLink className="ml-1 inline h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                        </a>
                      </div>
                      <button
                        onClick={() => toggleSaved(item)}
                        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${isSaved(item) ? 'border-[var(--ex-accent)]/30 bg-[var(--ex-accent)]/10 text-[var(--ex-accent)]' : 'border-[var(--ex-line)] text-[var(--ex-faint)] hover:text-[var(--ex-text)]'}`}
                        aria-label={isSaved(item) ? 'Remove saved story' : 'Save story'}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isSaved(item) ? 'fill-current' : ''}`} />
                      </button>
                    </article>
                  ))}
                  {!filtered.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No headlines match these filters.</div>}
                </div>
              )}
            </Panel>
          </div>

          <div className="grid content-start gap-3">
            <Panel title="Saved stories" sub={`${saved.length} browser-local bookmarks`}>
              {saved.length ? (
                <div className="grid max-h-[360px] gap-2 overflow-y-auto pr-1">
                  {saved.map((item) => (
                    <div key={item.link} className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-2.5">
                      <div className="flex items-center gap-1.5"><Pill tone="gold">{item.symbol}</Pill><span className="text-[9px] text-[var(--ex-muted)]">{relativeTime(item.savedAt)}</span></div>
                      <a href={item.link} target="_blank" rel="noreferrer" className="mt-1 block text-[11px] font-medium leading-snug text-[var(--ex-text-2)] hover:text-[var(--ex-accent)]">{item.title}</a>
                      <button onClick={() => toggleSaved(item)} className="mt-1.5 text-[9px] font-semibold text-[var(--ex-muted)] hover:text-[var(--ex-down)]">Remove</button>
                    </div>
                  ))}
                </div>
              ) : <p className="text-xs text-[var(--ex-muted)]">Bookmark a headline to keep it in this browser. Nothing is sent to a server.</p>}
            </Panel>

            <Panel title="Symbols in this stream">
              <div className="flex flex-wrap gap-1.5">
                {symbols.map((s) => <Pill key={s} tone="muted">{s}</Pill>)}
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-[var(--ex-muted)]">
                A headline is tagged with the symbol whose feed returned it, not an inferred sentiment score.
              </p>
            </Panel>
          </div>
        </div>

        <Panel title="What this is not">
          <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
            This is a headline stream, not a real-time newswire and not investment advice. The feed can lag the publisher,
            and duplicate stories can appear across symbols. Always open the source article before acting.
          </p>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
