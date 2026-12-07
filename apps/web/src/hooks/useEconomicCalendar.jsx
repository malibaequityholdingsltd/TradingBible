import { useCallback, useEffect, useRef, useState } from 'react';
import apiServerClient from '@/lib/apiServerClient';

// Real economic calendar feed. The API merges the public Forex Factory week
// with curated admin events and falls back to Nasdaq or a labelled stale cache.
// When every provider misses, this hook returns an unavailable state — it never
// invents events, forecasts or actuals.
export function useEconomicCalendar({ refreshMs = 300000 } = {}) {
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | stale | unavailable | error
  const [source, setSource] = useState('');
  const [reason, setReason] = useState('');
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await apiServerClient.fetch('/economic-calendar');
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = await res.json();
      const rows = Array.isArray(data.events) ? data.events : [];
      setEvents(rows);
      setSource(data.source || '');
      setReason(data.reason || '');
      setStatus(data.available ? (data.stale ? 'stale' : 'ready') : 'unavailable');
    } catch {
      setStatus((prev) => (prev === 'ready' || prev === 'stale' ? 'stale' : 'error'));
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    const start = () => {
      if (stopped) return;
      clearInterval(timer.current);
      load();
      timer.current = setInterval(load, refreshMs);
    };
    const stop = () => clearInterval(timer.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else start();
    };
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load, refreshMs]);

  return { events, status, source, reason, refresh: load };
}

export default useEconomicCalendar;
