import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, Filter, Globe, AlertTriangle, RefreshCw, CalendarClock } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { PageBar, Card, Tabs, EmptyState, GhostButton } from '@/components/ui-kit';
import { useI18n } from '@/lib/i18n';
import { txt } from '@/lib/safeRender';
import apiServerClient from '@/lib/apiServerClient';

const TIMEZONES = [
  { id: 'local', key: 'cal.localTime' },
  { id: 'UTC', label: 'UTC' },
  { id: 'America/New_York', label: 'New York' },
  { id: 'Europe/London', label: 'London' },
  { id: 'Asia/Tokyo', label: 'Tokyo' },
  { id: 'Asia/Dubai', label: 'Dubai' },
];
const PREF_KEY = 'tb_calendar_prefs';

const IMPACT_META = {
  high: { key: 'cal.high', color: 'var(--impact-high, #ef4444)', bg: 'var(--impact-high-bg, rgba(239,68,68,0.12))', dot: 'bg-red-500' },
  medium: { key: 'cal.medium', color: 'var(--impact-medium, #f59e0b)', bg: 'var(--impact-medium-bg, rgba(245,158,11,0.12))', dot: 'bg-amber-500' },
  low: { key: 'cal.low', color: 'var(--impact-low, #64748b)', bg: 'var(--impact-low-bg, rgba(100,116,139,0.12))', dot: 'bg-slate-500' },
};

function fmtValue(v, unit) {
  if (v == null || v === '') return '—';
  return `${v}${unit || ''}`;
}

function loadPrefs() { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } }

function tzFormat(ms, tz, opts) {
  const options = { ...opts };
  if (tz !== 'local') options.timeZone = tz;
  return new Date(ms).toLocaleString('en-US', options);
}

function Countdown({ target }) {
  const [now, setNow] = useState(Date.now());
  const { t } = useI18n();
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const diff = target - now;
  if (diff <= 0) return <span className="text-[#8e8e93]">{t('cal.released')}</span>;
  const h = Math.floor(diff / 3.6e6), m = Math.floor((diff % 3.6e6) / 6e4), s = Math.floor((diff % 6e4) / 1000);
  const d = Math.floor(h / 24);
  return <span className="font-mono text-[#d4af37]">{d > 0 ? `${d}d ` : ''}{String(h % 24).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</span>;
}

export default function EconomicCalendarPage() {
  const { t } = useI18n();
  const prefs = loadPrefs();
  const [tz, setTz] = useState(prefs.tz || 'local');
  const [country, setCountry] = useState(prefs.country || 'all');
  const [impact, setImpact] = useState(prefs.impact || 'all');
  const [view, setView] = useState('week');

  const [allEvents, setAllEvents] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ok | unavailable | error
  const [reason, setReason] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => { localStorage.setItem(PREF_KEY, JSON.stringify({ tz, country, impact })); }, [tz, country, impact]);

  const fetchEvents = React.useCallback(async () => {
    setStatus('loading');
    try {
      const res = await apiServerClient.fetch('/economic-calendar');
      const data = await res.json();
      if (data.available && Array.isArray(data.events)) {
        setAllEvents(data.events);
        setStatus(data.events.length ? 'ok' : 'unavailable');
        if (!data.events.length) setReason(t('cal.noEvents'));
        setUpdatedAt(Date.now());
      } else {
        setAllEvents([]);
        setStatus('unavailable');
        setReason(data.reason || t('cal.noData'));
      }
    } catch {
      setAllEvents([]);
      setStatus('error');
      setReason(t('cal.unreachable'));
    }
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const countries = useMemo(() => {
    const set = new Set(allEvents.map((e) => e.country).filter(Boolean));
    return [...set].sort();
  }, [allEvents]);

  const events = useMemo(() => allEvents.filter((e) => {
    if (country !== 'all' && e.country !== country) return false;
    if (impact !== 'all' && e.impact !== impact) return false;
    return true;
  }), [allEvents, country, impact]);

  const now = Date.now();
  const windowMs = view === 'day' ? 864e5 : view === 'week' ? 7 * 864e5 : 30 * 864e5;
  const winStart = view === 'month' ? now - 3 * 864e5 : now - (view === 'week' ? 864e5 : 0);
  const winEnd = winStart + windowMs;
  const inWindow = events.filter((e) => e.time >= winStart - 864e5 && e.time <= winEnd);

  const nextHigh = allEvents.filter((e) => e.impact === 'high' && e.time > now).sort((a, b) => a.time - b.time)[0];

  const groups = useMemo(() => {
    const map = new Map();
    inWindow.forEach((e) => {
      const key = tzFormat(e.time, tz, { weekday: 'long', month: 'short', day: 'numeric' });
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    });
    return [...map.entries()];
  }, [inWindow, tz]);

  const viewLabel = { day: t('cal.day'), week: t('cal.week'), month: t('cal.month') };
  return (
    <AppLayout title={t('nav.economic')}>
      <div className="tb-page">
        <PageBar
          actions={<GhostButton onClick={fetchEvents} className="min-h-[36px] px-2.5 py-1.5 text-xs"><RefreshCw className="h-3.5 w-3.5" /> {t('c.refresh')}</GhostButton>}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6e6e73]">
          <span className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${status === 'ok' ? 'bg-emerald-400' : status === 'loading' ? 'bg-amber-400' : 'bg-red-400'}`} />
            {t('cal.from')}{updatedAt ? ` · ${t('cal.updated')} ${new Date(updatedAt).toLocaleTimeString()}` : ''}
          </span>
        </div>

        {nextHigh && (
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-500/12 text-red-400"><Clock className="h-5 w-5" /></div>
              <div className="mr-auto min-w-0">
                <div className="text-xs text-[#8e8e93]">{t('cal.nextHigh')}</div>
                <div className="truncate text-sm font-semibold text-[#f5f5f7]">{nextHigh.country} — {nextHigh.name}</div>
              </div>
              <div className="text-right"><div className="text-[10px] uppercase tracking-wider text-[#8e8e93]">{t('cal.countdown')}</div><div className="text-lg"><Countdown target={nextHigh.time} /></div></div>
            </div>
          </Card>
        )}

        <Tabs
          tabs={['day', 'week', 'month'].map((v) => ({ id: v, label: viewLabel[v] }))}
          active={view}
          onChange={setView}
        />
        <div className="tb-scroll-row">
          <div className="flex items-center gap-1 rounded-xl border border-[#d4af37]/15 bg-[#0f0f14] px-2"><Globe className="h-3.5 w-3.5 text-[#8e8e93]" /><select value={tz} onChange={(e) => setTz(e.target.value)} className="bg-transparent py-2 text-xs text-[#f5f5f7] outline-none">{TIMEZONES.map((z) => <option key={z.id} value={z.id}>{z.key ? t(z.key) : z.label}</option>)}</select></div>
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 text-xs text-[#f5f5f7] outline-none"><option value="all">{t('cal.allCountries')}</option>{countries.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          <select value={impact} onChange={(e) => setImpact(e.target.value)} className="rounded-xl border border-[#d4af37]/15 bg-[#0f0f14] px-2 py-2 text-xs text-[#f5f5f7] outline-none"><option value="all">{t('cal.anyImpact')}</option><option value="high">{t('cal.high')}</option><option value="medium">{t('cal.medium')}</option><option value="low">{t('cal.low')}</option></select>
        </div>

        {status === 'loading' ? (
          <Card><div className="py-16 text-center text-sm text-[#8e8e93]">{t('cal.loadingEv')}</div></Card>
        ) : status !== 'ok' ? (
          <EmptyState icon={AlertTriangle} title={t('cal.unavailable')} sub={reason} />
        ) : groups.length === 0 ? (
          <EmptyState icon={Filter} title={t('cal.noMatch')} />
        ) : (
          <div className="space-y-5">
            {groups.map(([day, evs]) => (
              <div key={day}>
                <div className="mb-2 flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#d4af37]/12 text-[#d4af37]"><CalendarDays className="h-4 w-4" /></span>
                  <span className="text-sm font-bold text-[#f5f5f7]">{day}</span>
                  <span className="h-px flex-1 bg-gradient-to-r from-[#d4af37]/30 to-transparent" />
                  <span className="rounded-full border border-[#d4af37]/25 px-2 py-0.5 font-mono text-[11px] text-[#d4af37]">{evs.length}</span>
                </div>
                <Card className="overflow-x-auto p-0">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#8e8e93]"><th className="p-3">{t('cal.thTime')}</th><th className="p-3">{t('cal.thCountry')}</th><th className="p-3">{t('cal.thEvent')}</th><th className="p-3 text-center">{t('cal.thImpact')}</th><th className="p-3 text-right">{t('cal.thPrev')}</th><th className="p-3 text-right">{t('cal.thForecast')}</th><th className="p-3 text-right">{t('cal.thActual')}</th></tr></thead>
                    <tbody>
                      {evs.map((e) => {
                        const im = IMPACT_META[txt(e.impact, '')] || IMPACT_META.low;
                        const imLabel = t(im.key);
                        const numA = e.actual == null ? NaN : parseFloat(String(e.actual).replace(/[^0-9.-]/g, ''));
                        const numF = e.forecast == null ? NaN : parseFloat(String(e.forecast).replace(/[^0-9.-]/g, ''));
                        const beat = !Number.isNaN(numA) && !Number.isNaN(numF) && numA >= numF;
                        return (
                          <tr key={e.id} className={`border-t border-white/5 ${e.time > now ? '' : 'opacity-90'}`}>
                            <td className="p-3 font-mono text-[#c7c7cc]">{tzFormat(e.time, tz, { hour: '2-digit', minute: '2-digit' })}</td>
                            <td className="p-3"><span className="text-[#f5f5f7]">{txt(e.country, '—')}</span></td>
                            <td className="p-3 text-[#f5f5f7]">{txt(e.name, '—')}</td>
                            <td className="p-3 text-center"><span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]" style={{ color: im.color, background: im.bg }}><span className={`h-1.5 w-1.5 rounded-full ${im.dot}`} />{imLabel}</span></td>
                            <td className="p-3 text-right font-mono text-[#8e8e93]">{fmtValue(e.previous, e.unit)}</td>
                            <td className="p-3 text-right font-mono text-[#c7c7cc]">{fmtValue(e.forecast, e.unit)}</td>
                            <td className={`p-3 text-right font-mono ${e.actual == null ? 'text-[#636366]' : beat ? 'text-emerald-400' : 'text-red-400'}`}>{fmtValue(e.actual, e.unit)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
