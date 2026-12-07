import { useEffect, useRef, useState, useCallback } from 'react';
import apiServerClient from '@/lib/apiServerClient';

// Single-source quotes: every symbol resolves through GET /quotes (Yahoo
// reference feed, keyed providers and Binance fallback server-side). The
// aggregate status only says live when every resolved row is actually live;
// Yahoo/Alpha Vantage rows make it delayed, and an unresolved symbol makes it
// partial or unavailable. No source is promoted to real-time by the UI.
function deriveFeedStatus(rows) {
  if (!rows.length) return 'unavailable';
  const resolved = rows.filter((row) => row && row.price != null && row.source !== 'unavailable');
  if (!resolved.length) return 'unavailable';
  if (resolved.length < rows.length) return 'partial';
  const live = resolved.filter((row) => row.live === true).length;
  const closed = resolved.filter((row) => row.source === 'close' || row.closed === true).length;
  const delayed = resolved.length - live - closed;
  if (closed === resolved.length) return 'closed';
  if (live && delayed) return 'mixed';
  if (live && closed) return 'mixed';
  if (live) return 'live';
  if (delayed && closed) return 'mixed';
  if (delayed) return 'delayed';
  return 'unavailable';
}

export function useQuotes(symbols, { refreshMs = 30000 } = {}) {
  const [quotes, setQuotes] = useState({});
  const [status, setStatus] = useState('loading'); // loading | live | delayed | mixed | partial | closed | stale | unavailable | error
  const timer = useRef(null);
  const backoffUntil = useRef(0);
  const quotesRef = useRef({});
  const key = (symbols || []).join(',');

  useEffect(() => {
    quotesRef.current = quotes;
  }, [quotes]);

  const fetchData = useCallback(async () => {
    const list = key.split(',').filter(Boolean);
    if (!list.length) { setStatus('unavailable'); return; }
    if (Date.now() < backoffUntil.current) return;
    try {
      const res = await apiServerClient.fetch(`/quotes?symbols=${encodeURIComponent(list.join(','))}`);
      if (!res.ok) {
        if (res.status === 429) backoffUntil.current = Date.now() + 45000;
        throw new Error(`status ${res.status}`);
      }
      const data = await res.json();
      const rows = Array.isArray(data.quotes) ? data.quotes : [];
      setQuotes((prev) => {
        const map = { ...prev };
        rows.forEach((q) => { map[q.symbol] = q; });
        return map;
      });
      backoffUntil.current = 0;
      setStatus(deriveFeedStatus(rows));
    } catch {
      setStatus(Object.keys(quotesRef.current).length ? 'stale' : 'error');
    }
  }, [key]);

  useEffect(() => {
    let stopped = false;
    const start = () => {
      if (stopped) return;
      clearInterval(timer.current);
      fetchData();
      timer.current = setInterval(fetchData, refreshMs);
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
  }, [fetchData, refreshMs]);

  return { quotes, status, refresh: fetchData };
}

export default useQuotes;
