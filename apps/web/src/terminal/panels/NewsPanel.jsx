// NewsPanel — the combined news desk: top high-impact Economic Calendar
// events for the symbol, live symbol headlines, and news TV channels with
// their subtitles. Shared by the Terminal Pro news view and the dock's
// news tab so both stay identical.
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Tv, Flame } from 'lucide-react';
import { eventsForSymbol } from '@/lib/econEvents';
import { useEconomicCalendar } from '@/hooks/useEconomicCalendar';
import { useLiveChannels } from '@/lib/liveChannels';
import apiServerClient from '@/lib/apiServerClient';

export function useHeadlines(symbol) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!symbol) return undefined;
    let live = true;
    setLoading(true);
    apiServerClient.fetch(`/market-news?symbol=${encodeURIComponent(symbol)}`)
      .then((r) => r.json())
      .then((d) => { if (live) setItems(d.headlines || []); })
      .catch(() => {})
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [symbol]);
  return { items, loading };
}

export default function NewsPanel({ symbol, headlineLimit = 6, channelLimit = 8, fill = false }) {
  const { events: calendarEvents, status: calendarStatus } = useEconomicCalendar();
  const highImpact = useMemo(() => (
    eventsForSymbol(calendarEvents, symbol, { limit: 200 })
      .filter((event) => event.impact === 'high' || event.importance === 'high')
      .slice(0, 5)
  ), [calendarEvents, symbol]);
  const channels = useLiveChannels();
  const newsChannels = useMemo(() => channels.filter((c) => c.desk !== 'Music').slice(0, channelLimit), [channels, channelLimit]);
  const { items: headlines, loading: newsLoading } = useHeadlines(symbol);

  return (
    <div className={fill ? 'grid h-full min-h-0 min-w-0 grid-cols-1 gap-5 overflow-y-auto bg-[var(--tbv-bg)] p-3 text-[var(--tbv-text)] sm:p-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:overflow-hidden' : 'space-y-4'}>
      <div className={fill ? 'flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto pr-1' : 'space-y-4'}>
        {/* High-impact economic events affecting this symbol */}
        <section className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--tbv-down)]">
              <Flame className="h-3.5 w-3.5" /> High-impact · {symbol}
            </p>
            <Link to="/app/economic-calendar" className="shrink-0 text-xs font-semibold text-[var(--tbv-gold)] hover:underline">Full calendar</Link>
          </div>
          {highImpact.length === 0
            ? <p className="text-[13px] text-[var(--tbv-muted)]">
              {calendarStatus === 'loading'
                ? 'Loading the economic calendar…'
                : calendarStatus === 'ready' || calendarStatus === 'stale'
                  ? `No high-impact events for ${symbol} this week.`
                  : 'Economic calendar feed unavailable — no events shown.'}
            </p>
            : (
              <div className="space-y-1">
                {highImpact.map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--tbv-down)]/20 bg-[var(--tbv-down)]/[0.05] px-2.5 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--tbv-text)]">{e.name} <span className="text-[var(--tbv-muted)]">({e.country || '—'})</span></span>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--tbv-muted)]">
                      {new Date(e.time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
        </section>

        {/* Symbol headlines */}
        <section className={fill ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'min-w-0'}>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--tbv-gold)]">Headlines · {symbol}</p>
          {headlines.length === 0
            ? (newsLoading
              ? <p className="text-[13px] text-[var(--tbv-muted)]">Loading {symbol} headlines…</p>
              : <p className="text-[13px] text-[var(--tbv-muted)]">No fresh headlines for {symbol} right now.</p>)
            : (
              <div className={fill ? 'min-h-0 flex-1 space-y-1 overflow-y-auto pr-1' : 'space-y-1.5'}>
                {headlines.slice(0, headlineLimit).map((h, i) => (
                  <a key={i} href={h.link} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-3 rounded-lg border border-transparent px-2 py-1.5 hover:border-[var(--tbv-line)] hover:bg-[var(--tbv-panel-2)]">
                    <span className="min-w-0 flex-1 text-[13px] leading-snug text-[var(--tbv-text-2)] group-hover:text-[var(--tbv-text)]">{h.title}</span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[var(--tbv-muted)]">
                      {h.pubDate ? new Date(h.pubDate).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ))}
              </div>
            )}
        </section>
      </div>

      {/* News TV channels with subtitles */}
      <section className={fill ? 'flex min-h-0 min-w-0 flex-col overflow-hidden' : 'min-w-0'}>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--tbv-gold)]">
            <Tv className="h-3.5 w-3.5" /> News TV
          </p>
          <Link to="/tv" className="shrink-0 text-xs font-semibold text-[var(--tbv-gold)] hover:underline">Watch live</Link>
        </div>
        <div className={fill ? 'grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-y-auto pr-1' : 'grid grid-cols-1 gap-1.5 xl:grid-cols-2'}>
          {newsChannels.map((c) => (
            <Link key={c.id} to="/tv" className="group min-w-0 rounded-lg border border-[var(--tbv-line)] bg-[var(--tbv-panel)] px-2.5 py-2 hover:border-[var(--tbv-gold)]/35">
              <span className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--tbv-text)] group-hover:text-[var(--tbv-gold)]">{c.title}</span>
                <span className="ml-auto shrink-0 rounded bg-[var(--tbv-gold)]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--tbv-gold)]">{c.desk}</span>
              </span>
              {c.blurb ? <span className="mt-0.5 block truncate text-xs text-[var(--tbv-muted)]">{c.blurb}</span> : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
