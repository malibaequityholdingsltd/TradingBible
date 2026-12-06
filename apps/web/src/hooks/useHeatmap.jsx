import { useEffect, useRef, useState, useCallback } from 'react';
import apiServerClient from '@/lib/apiServerClient';

// A malformed upstream cell must never white-screen the page — coerce
// every field to a safe primitive before it reaches render.
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const str = (v) => (typeof v === 'string' ? v : '');
function cleanCell(c) {
  if (!c || typeof c !== 'object') return null;
  return {
    symbol: str(c.symbol), name: str(c.name),
    price: num(c.price), changePercent: num(c.changePercent),
    changeAmount: num(c.changeAmount), volume: num(c.volume),
    quoteVolume: num(c.quoteVolume), marketCap: num(c.marketCap),
    live: c.live === true, delayed: c.delayed === true,
    source: str(c.source), market: str(c.market),
  };
}

// Fetches heatmap cells for a category + period, refreshing periodically.
export function useHeatmap(type, period, refreshMs = 25000) {
  const [cells, setCells] = useState([]);
  const [status, setStatus] = useState('loading');
  const [meta, setMeta] = useState({ source: '', delayed: false, asOf: '' });
  const [nonce, setNonce] = useState(0);
  const timer = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await apiServerClient.fetch(`/heatmap?type=${type}&period=${period}`);
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = await res.json();
      setCells((data.cells || []).map(cleanCell).filter(Boolean));
      setMeta({
        source: str(data.source),
        delayed: data.delayed === true,
        asOf: str(data.asOf),
      });
      setStatus('ready');
    } catch {
      // Keep the last successful cells on screen, but never keep claiming
      // they are live: the feed state must surface the failed refresh.
      setStatus('error');
    }
  }, [type, period, nonce]);

  useEffect(() => {
    setStatus('loading');
    setMeta({ source: '', delayed: false, asOf: '' });
    fetchData();
    timer.current = setInterval(fetchData, refreshMs);
    return () => clearInterval(timer.current);
  }, [fetchData, refreshMs]);

  const retry = useCallback(() => {
    setStatus('loading');
    setNonce((n) => n + 1);
  }, []);

  return { cells, status, retry, ...meta };
}

export default useHeatmap;
