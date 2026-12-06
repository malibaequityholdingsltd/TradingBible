import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft, ChevronRight, RefreshCw,
} from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, Pill, SearchInput, Segmented, Select, SourceLine, Td, Th, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import { currentMonth, fmtCompact, fmtDate, fmtNum, fmtTime, todayIso } from '@/lib/marketLab';

const TABS = [
  { id: 'economic', label: 'Economic' },
  { id: 'earnings', label: 'Earnings' },
  { id: 'dividends', label: 'Dividends' },
  { id: 'ipos', label: 'IPOs' },
];

const IMPACT_TONE = { high: 'down', medium: 'warning', low: 'muted' };

function localIso(value = Date.now()) {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
function shiftDate(iso, days) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localIso(date.getTime());
}
function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(year, m - 1 + delta, 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function dateLabel(iso) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function MarketCalendarsPage() {
  const [tab, setTab] = useState('economic');
  const [date, setDate] = useState(todayIso());
  const [month, setMonth] = useState(currentMonth());
  const [payload, setPayload] = useState({ rows: [], events: [], source: '', available: true, delayed: false, stale: false, reason: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [impact, setImpact] = useState('all');
  const [country, setCountry] = useState('all');
  const [ipoStatus, setIpoStatus] = useState('all');
  const [view, setView] = useState('week');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const url = tab === 'economic'
        ? '/economic-calendar'
        : `/market-calendar?type=${tab}&${tab === 'ipos' ? `month=${month}` : `date=${date}`}`;
      const res = await apiServerClient.fetch(url);
      const json = await res.json();
      setPayload({
        rows: Array.isArray(json.rows) ? json.rows : [],
        events: Array.isArray(json.events) ? json.events : [],
        source: json.source || '',
        available: json.available !== false,
        delayed: json.delayed === true,
        stale: json.stale === true,
        reason: json.reason || '',
      });
      if (json.available === false) setError(json.reason || 'The calendar feed is unavailable.');
    } catch (err) {
      setPayload({ rows: [], events: [], source: '', available: false });
      setError(String(err?.message || 'Could not reach the calendar feed.'));
    } finally {
      setLoading(false);
    }
  }, [tab, date, month]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setQuery(''); }, [tab]);

  const economic = useMemo(() => payload.events.map((event) => ({
    ...event,
    iso: localIso(Number(event.time)),
  })), [payload.events]);

  const countries = useMemo(() => [...new Set(economic.map((event) => event.country).filter(Boolean))].sort(), [economic]);

  const filteredEconomic = useMemo(() => {
    const q = query.trim().toLowerCase();
    return economic.filter((event) => {
      if (impact !== 'all' && event.impact !== impact) return false;
      if (country !== 'all' && event.country !== country) return false;
      if (q && !`${event.name} ${event.country}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [economic, impact, country, query]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payload.rows.filter((row) => {
      if (tab === 'ipos' && ipoStatus !== 'all' && row.status !== ipoStatus) return false;
      if (q && !`${row.symbol} ${row.name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [payload.rows, query, tab, ipoStatus]);

  const groupedEconomic = useMemo(() => {
    const map = new Map();
    const sorted = [...filteredEconomic].sort((a, b) => Number(a.time) - Number(b.time));
    for (const event of sorted) {
      if (!map.has(event.iso)) map.set(event.iso, []);
      map.get(event.iso).push(event);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filteredEconomic]);

  // A week board keeps the Mon-Fri frame even when a day has no matching
  // events; weekend events, when the provider sends them, get their own column.
  const weekColumns = useMemo(() => {
    if (!groupedEconomic.length) return [];
    const firstIso = groupedEconomic[0][0];
    const first = new Date(`${firstIso}T12:00:00`);
    const mondayShift = first.getDay() === 0 ? -6 : 1 - first.getDay();
    const monday = shiftDate(firstIso, mondayShift);
    const days = new Set(Array.from({ length: 5 }, (_, index) => shiftDate(monday, index)));
    for (const [iso] of groupedEconomic) days.add(iso);
    const byDate = new Map(groupedEconomic);
    return [...days].sort().map((iso) => [iso, byDate.get(iso) || []]);
  }, [groupedEconomic]);

  const highImpact = economic.filter((event) => event.impact === 'high').length;
  const released = economic.filter((event) => event.released).length;

  const step = (delta) => {
    if (tab === 'ipos') setMonth((prev) => shiftMonth(prev, delta));
    else setDate((prev) => shiftDate(prev, delta));
  };

  return (
    <MarketLabShell
      title="Calendars"
      description="One calendar surface for macro releases, company earnings, ex-dividend dates and IPO filings. Economic events use Forex Factory's weekly feed; company events use Nasdaq's public calendar."
      status={tab}
      actions={
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Panel><div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ex-muted)]">Events in view</div><div className="mt-1 font-mono text-2xl font-semibold text-[var(--ex-text)]">{tab === 'economic' ? filteredEconomic.length : filteredRows.length}</div><div className="mt-1 text-[10px] text-[var(--ex-muted)]">{tab === 'economic' ? 'weekly macro feed' : `${tab} calendar`}</div></Panel>
          <Panel><div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ex-muted)]">{tab === 'economic' ? 'High impact' : 'Rows available'}</div><div className="mt-1 font-mono text-2xl font-semibold text-[var(--ex-warning)]">{tab === 'economic' ? highImpact : payload.rows.length}</div><div className="mt-1 text-[10px] text-[var(--ex-muted)]">{tab === 'economic' ? `${released} already released` : 'provider rows before filters'}</div></Panel>
          <Panel><div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--ex-muted)]">Feed state</div><div className="mt-1 flex items-center gap-2"><Pill tone={payload.available ? 'up' : 'warning'}>{payload.available ? 'Connected' : 'Unavailable'}</Pill></div><div className="mt-1 text-[10px] text-[var(--ex-muted)]">{payload.source || 'no provider'} · {tab === 'economic' ? (payload.source === 'nasdaq' ? 'daily fallback' : payload.stale ? 'cached' : 'weekly') : 'delayed'}</div></Panel>
        </div>

        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
            <Segmented options={TABS} value={tab} onChange={setTab} ariaLabel="Calendar type" />
            <SourceLine source={payload.source} delayed={tab !== 'economic' || payload.delayed || payload.stale} count={tab === 'economic' ? filteredEconomic.length : filteredRows.length} loading={loading} />
          </div>

          <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
            {tab === 'ipos' ? (
              <div className="flex items-center gap-1.5">
                <button onClick={() => step(-1)} className="grid h-[34px] w-[34px] place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
                <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2 text-xs text-[var(--ex-text)]" />
                <button onClick={() => step(1)} className="grid h-[34px] w-[34px] place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
              </div>
            ) : tab === 'economic' ? (
              <>
                <Select value={impact} onChange={setImpact} ariaLabel="Impact" options={[{ id: 'all', label: 'All impacts' }, { id: 'high', label: 'High impact' }, { id: 'medium', label: 'Medium impact' }, { id: 'low', label: 'Low impact' }]} />
                <Select value={country} onChange={setCountry} ariaLabel="Country" options={[{ id: 'all', label: 'All countries' }, ...countries.map((c) => ({ id: c, label: c }))]} />
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button onClick={() => step(-1)} className="grid h-[34px] w-[34px] place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></button>
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2 text-xs text-[var(--ex-text)]" />
                <button onClick={() => step(1)} className="grid h-[34px] w-[34px] place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Next day"><ChevronRight className="h-4 w-4" /></button>
                <button onClick={() => setDate(todayIso())} className="ml-1 rounded-lg border border-[var(--ex-line)] px-2.5 py-1.5 text-xs text-[var(--ex-text-2)]">Today</button>
              </div>
            )}
            <SearchInput value={query} onChange={setQuery} placeholder={tab === 'economic' ? 'Event or country…' : 'Symbol or company…'} />
            {tab === 'economic' && (
              <div className="ml-auto">
                <Segmented
                  options={[{ id: 'week', label: 'Week' }, { id: 'list', label: 'List' }]}
                  value={view}
                  onChange={setView}
                  ariaLabel="Calendar layout"
                />
              </div>
            )}
            {tab === 'ipos' && (
              <Select value={ipoStatus} onChange={setIpoStatus} ariaLabel="IPO status" options={[{ id: 'all', label: 'All stages' }, { id: 'priced', label: 'Priced' }, { id: 'upcoming', label: 'Upcoming' }, { id: 'filed', label: 'Filed' }, { id: 'withdrawn', label: 'Withdrawn' }]} />
            )}
          </div>

          {loading ? (
            <Loading label="Loading calendar…" />
          ) : error && !(tab === 'economic' ? payload.events.length : payload.rows.length) ? (
            <div className="p-3.5"><Unavailable reason={error} onRetry={load} /></div>
          ) : tab === 'economic' ? (
            view === 'week' ? (
              <div className="overflow-x-auto p-3">
                <div className="mb-2 flex min-w-[980px] flex-wrap items-center gap-3 font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--ex-down)]" />High</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--ex-warning)]" />Medium</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--ex-muted)]" />Low</span>
                  <span className="ml-auto">Times shown in your local timezone</span>
                </div>
                {!groupedEconomic.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No events match these filters.</div>}
                <div
                  className="grid gap-2"
                  style={{
                    minWidth: Math.max(980, weekColumns.length * 190),
                    gridTemplateColumns: `repeat(${Math.max(weekColumns.length, 5)}, minmax(190px, 1fr))`,
                  }}
                >
                  {weekColumns.map(([iso, events]) => (
                    <section key={iso} className="min-w-0 overflow-hidden rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)]">
                      <header className="flex items-center justify-between gap-2 border-b border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2.5 py-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--ex-accent)]">{dateLabel(iso)}</span>
                        <span className="font-mono text-[9px] text-[var(--ex-muted)]">{events.length}</span>
                      </header>
                      <div className="min-h-[120px] space-y-1 p-1.5">
                        {events.map((event) => (
                          <div
                            key={event.id}
                            title={`${event.name} · ${event.country}`}
                            className="block w-full rounded-lg border border-transparent bg-[var(--ex-panel-2)] px-2 py-1.5 text-left"
                          >
                            <span className="flex items-center justify-between gap-1.5">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${event.impact === 'high' ? 'bg-[var(--ex-down)]' : event.impact === 'medium' ? 'bg-[var(--ex-warning)]' : 'bg-[var(--ex-muted)]'}`} />
                                <span className="font-mono text-[9px] text-[var(--ex-muted)]">{fmtTime(Number(event.time))}</span>
                                <span className="font-mono text-[9px] font-bold text-[var(--ex-text-2)]">{event.country}</span>
                              </span>
                              <span className="shrink-0 font-mono text-[9px] text-[var(--ex-muted)]">{event.actual ?? '—'}</span>
                            </span>
                            <span className="mt-1 line-clamp-2 block text-[11px] font-medium leading-snug text-[var(--ex-text)]">{event.name}</span>
                            <span className="mt-0.5 block font-mono text-[9px] text-[var(--ex-muted)]">F {event.forecast ?? '—'} · P {event.previous ?? '—'}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            ) : (
            <div className="divide-y divide-[var(--ex-line)]">
              {!groupedEconomic.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No events match these filters.</div>}
              {groupedEconomic.map(([iso, events]) => (
                <div key={iso}>
                  <div className="flex items-center justify-between bg-[var(--ex-panel-2)] px-3.5 py-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--ex-accent)]">{dateLabel(iso)}</span>
                    <span className="text-[10px] text-[var(--ex-muted)]">{events.length} events</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse">
                      <tbody>
                        {events.map((event) => (
                          <tr key={event.id} className="border-b border-[var(--ex-line)]/60 last:border-0 hover:bg-[var(--ex-panel-2)]/50">
                            <Td className="w-20 font-mono text-[var(--ex-muted)]">{fmtTime(Number(event.time))}</Td>
                            <Td className="w-16"><span className="rounded bg-[var(--ex-panel-2)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ex-text-2)]">{event.country}</span></Td>
                            <Td className="min-w-[260px] font-medium text-[var(--ex-text)]">{event.name}</Td>
                            <Td><Pill tone={IMPACT_TONE[event.impact] || 'muted'}>{event.impact}</Pill></Td>
                            <Td align="right" className="w-20 font-mono">{event.actual ?? '—'}</Td>
                            <Td align="right" className="w-20 font-mono text-[var(--ex-muted)]">{event.forecast ?? '—'}</Td>
                            <Td align="right" className="w-20 font-mono text-[var(--ex-muted)]">{event.previous ?? '—'}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse">
                <thead className="bg-[var(--ex-panel-2)]">
                  <tr>
                    {tab === 'earnings' && <><Th>Symbol</Th><Th>Company</Th><Th>Time</Th><Th align="right">Market cap</Th><Th align="right">EPS est.</Th><Th align="right">Last year</Th><Th>Quarter</Th></>}
                    {tab === 'dividends' && <><Th>Symbol</Th><Th>Company</Th><Th>Ex-date</Th><Th align="right">Amount</Th><Th align="right">Annual</Th><Th>Payment</Th><Th>Record</Th></>}
                    {tab === 'ipos' && <><Th>Symbol</Th><Th>Company</Th><Th>Exchange</Th><Th align="right">Price</Th><Th align="right">Shares</Th><Th align="right">Offer</Th><Th>Date</Th><Th>Status</Th></>}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} className="border-t border-[var(--ex-line)]/70 hover:bg-[var(--ex-panel-2)]/60">
                      <Td className="font-mono font-semibold text-[var(--ex-text)]">{row.symbol || '—'}</Td>
                      <Td className="max-w-[340px] truncate">{row.name || '—'}</Td>
                      {tab === 'earnings' && <><Td>{row.time}</Td><Td align="right" className="font-mono">{fmtCompact(row.marketCap)}</Td><Td align="right" className="font-mono">{row.epsForecast || '—'}</Td><Td align="right" className="font-mono">{row.lastYearEps || '—'}</Td><Td>{row.quarterEnding || '—'}</Td></>}
                      {tab === 'dividends' && <><Td>{fmtDate(row.exDate)}</Td><Td align="right" className="font-mono">{fmtNum(row.amount, 4)}</Td><Td align="right" className="font-mono">{fmtNum(row.annualDividend, 4)}</Td><Td>{fmtDate(row.paymentDate)}</Td><Td>{fmtDate(row.recordDate)}</Td></>}
                      {tab === 'ipos' && <><Td>{row.exchange || '—'}</Td><Td align="right" className="font-mono">{row.price != null ? `$${fmtNum(row.price, 2)}` : '—'}</Td><Td align="right" className="font-mono">{fmtCompact(row.shares)}</Td><Td align="right" className="font-mono">{row.offerAmount != null ? `$${fmtCompact(row.offerAmount)}` : '—'}</Td><Td>{fmtDate(row.date)}</Td><Td><Pill tone={row.status === 'priced' ? 'up' : row.status === 'withdrawn' ? 'down' : 'muted'}>{row.status || '—'}</Pill></Td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredRows.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No calendar rows to show.</div>}
            </div>
          )}
        </Panel>

        <Panel title="Feed notes">
          <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-2">
            <p><strong className="text-[var(--ex-text-2)]">Economic</strong> — Forex Factory weekly JSON. Event times are provider timestamps; impacted markets are not inferred here.</p>
            <p><strong className="text-[var(--ex-text-2)]">Earnings, dividends, IPOs</strong> — Nasdaq public calendars. Company-reported dates can move; always confirm against the filing.</p>
          </div>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
