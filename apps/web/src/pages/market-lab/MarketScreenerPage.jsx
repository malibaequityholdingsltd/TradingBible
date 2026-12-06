import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, Download, ExternalLink, RefreshCw, Search, Star,
} from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Change, Loading, Panel, Pill, SearchInput, Segmented, Select, SourceLine,
  Td, Th, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import { downloadCsv, fmtCompact, fmtNum, fmtPrice, loadLocal, saveLocal } from '@/lib/marketLab';

const TYPES = [
  { id: 'stocks', label: 'Stocks' },
  { id: 'etfs', label: 'ETFs' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'cex', label: 'CEX pairs' },
  { id: 'dex', label: 'DEX pairs' },
  { id: 'bonds', label: 'Bonds' },
];

const COLUMNS = {
  stocks: [
    ['symbol', 'Symbol'], ['name', 'Name'], ['price', 'Last'], ['changePercent', 'Change'],
    ['volume', 'Volume'], ['marketCap', 'Market cap'], ['sector', 'Sector'],
  ],
  etfs: [
    ['symbol', 'Symbol'], ['name', 'Name'], ['price', 'Last'], ['changePercent', 'Change'],
    ['oneYearPercent', '1Y'], ['change', 'Net change'],
  ],
  crypto: [
    ['symbol', 'Asset'], ['pair', 'Pair'], ['price', 'Last'], ['changePercent', '24h'],
    ['quoteVolume', '24h volume'], ['high', 'High'], ['low', 'Low'],
  ],
  cex: [
    ['symbol', 'Asset'], ['pair', 'Pair'], ['price', 'Last'], ['changePercent', '24h'],
    ['quoteVolume', '24h volume'], ['high', 'High'], ['low', 'Low'],
  ],
  dex: [
    ['symbol', 'Asset'], ['pair', 'Pair'], ['chain', 'Chain'], ['dex', 'DEX'],
    ['price', 'Price'], ['changePercent', '24h'], ['liquidity', 'Liquidity'], ['volume', '24h volume'],
  ],
  bonds: [
    ['symbol', 'Ticker'], ['name', 'Fund'], ['group', 'Exposure'], ['price', 'Last'],
    ['changePercent', 'Change'], ['volume', 'Volume'],
  ],
};

const SORTS = {
  stocks: ['marketCap', 'changePercent', 'volume', 'price'],
  etfs: ['oneYearPercent', 'changePercent', 'price'],
  crypto: ['quoteVolume', 'changePercent', 'price'],
  cex: ['quoteVolume', 'changePercent', 'price'],
  dex: ['liquidity', 'volume', 'changePercent', 'price'],
  bonds: ['changePercent', 'price', 'volume'],
};

function defaultSort(type) {
  if (type === 'stocks') return { key: 'marketCap', dir: 'desc' };
  if (type === 'etfs') return { key: 'changePercent', dir: 'desc' };
  if (type === 'crypto' || type === 'cex') return { key: 'quoteVolume', dir: 'desc' };
  if (type === 'dex') return { key: 'liquidity', dir: 'desc' };
  return { key: 'changePercent', dir: 'desc' };
}

function terminalSymbol(row) {
  if (!row?.symbol) return '';
  if (row.market === 'crypto' || row.market === 'cex') return `${row.symbol}USD`;
  return row.symbol;
}

const STORAGE = 'tb_marketlab_watchlist_v1';

export default function MarketScreenerPage() {
  const [type, setType] = useState('stocks');
  const [rows, setRows] = useState([]);
  const [source, setSource] = useState('');
  const [delayed, setDelayed] = useState(false);
  const [asOf, setAsOf] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState('all');
  const [sector, setSector] = useState('all');
  const [size, setSize] = useState('all');
  const [sort, setSort] = useState(defaultSort('stocks'));
  const [watchlist, setWatchlist] = useState(() => loadLocal(STORAGE, []));
  const [limit, setLimit] = useState(150);

  useEffect(() => { saveLocal(STORAGE, watchlist); }, [watchlist]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiServerClient.fetch(`/screener?type=${encodeURIComponent(type)}`);
      const json = await res.json();
      setRows(Array.isArray(json.rows) ? json.rows : []);
      setSource(json.source || '');
      setDelayed(Boolean(json.delayed));
      setAsOf(json.asOf || '');
      if (!json.available) setError(json.reason || 'The feed returned no rows.');
    } catch (err) {
      setRows([]);
      setError(String(err?.message || 'Could not reach the screener feed.'));
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    setSort(defaultSort(type));
    setSector('all');
    setSize('all');
    setDirection('all');
    setQuery('');
    setLimit(150);
  }, [type]);

  const sectors = useMemo(() => {
    if (type !== 'stocks') return [];
    return [...new Set(rows.map((r) => r.sector).filter(Boolean))].sort();
  }, [rows, type]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = size === '1b' ? 1e9 : size === '10b' ? 1e10 : size === '100b' ? 1e11 : 0;
    const list = rows.filter((row) => {
      if (q && !`${row.symbol} ${row.name} ${row.pair || ''} ${row.chain || ''} ${row.sector || ''}`.toLowerCase().includes(q)) return false;
      if (direction === 'gainers' && !(Number(row.changePercent) > 0)) return false;
      if (direction === 'losers' && !(Number(row.changePercent) < 0)) return false;
      if (sector !== 'all' && row.sector !== sector) return false;
      if (min && !((Number(row.marketCap) || 0) >= min)) return false;
      return true;
    });
    const key = sort.key;
    return list.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      const an = Number(av);
      const bn = Number(bv);
      let cmp;
      if (Number.isFinite(an) && Number.isFinite(bn)) cmp = an - bn;
      else cmp = String(av ?? '').localeCompare(String(bv ?? ''));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [rows, query, direction, sector, size, sort]);

  const visible = filtered.slice(0, limit);
  const columns = COLUMNS[type] || COLUMNS.stocks;

  const toggleWatch = (symbol) => {
    setWatchlist((prev) => prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]);
  };

  const setSorting = (key) => {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };

  const exportRows = () => downloadCsv(`tradingbible-${type}-screener.csv`, filtered.slice(0, 3000));

  return (
    <MarketLabShell
      title="Screener"
      description="Filter the listed universe by price, move, size, volume, sector and liquidity. Stocks and ETFs are delayed Nasdaq data; crypto and DEX pairs are live public feeds."
      status={source ? `${source} · ${delayed ? 'delayed' : 'live'}` : undefined}
      actions={
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
            <Segmented options={TYPES} value={type} onChange={setType} ariaLabel="Screener universe" />
            <SourceLine source={source} delayed={delayed} asOf={asOf} count={filtered.length} />
          </div>

          <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ex-faint)]" />
              <SearchInput value={query} onChange={setQuery} placeholder="Symbol, name, sector…" />
            </div>
            <Segmented
              options={[{ id: 'all', label: 'All' }, { id: 'gainers', label: 'Gainers' }, { id: 'losers', label: 'Losers' }]}
              value={direction}
              onChange={setDirection}
              ariaLabel="Direction"
            />
            {type === 'stocks' && (
              <Select
                value={sector}
                onChange={setSector}
                ariaLabel="Sector"
                options={[{ id: 'all', label: 'All sectors' }, ...sectors.map((s) => ({ id: s, label: s }))]}
              />
            )}
            {(type === 'stocks' || type === 'etfs') && (
              <Select
                value={size}
                onChange={setSize}
                ariaLabel="Market cap"
                options={[
                  { id: 'all', label: 'Any size' },
                  { id: '1b', label: '$1B+' },
                  { id: '10b', label: '$10B+' },
                  { id: '100b', label: '$100B+' },
                ]}
              />
            )}
            <Select
              value={sort.key}
              onChange={(key) => setSort((prev) => ({ ...prev, key }))}
              ariaLabel="Sort column"
              options={(SORTS[type] || []).map((key) => ({ id: key, label: `Sort: ${columns.find(([col]) => col === key)?.[1] || key}` }))}
            />
            <button onClick={() => setSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' }))} className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 text-xs text-[var(--ex-text-2)] hover:border-[var(--ex-accent)]/40" aria-label="Toggle sort direction">
              {sort.dir === 'desc' ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
              {sort.dir === 'desc' ? 'Desc' : 'Asc'}
            </button>
            <button onClick={exportRows} className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 text-xs text-[var(--ex-text-2)] hover:border-[var(--ex-accent)]/40">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            {watchlist.length > 0 && (
              <Pill tone="gold"><Star className="h-2.5 w-2.5" /> {watchlist.length} saved</Pill>
            )}
          </div>

          {loading ? (
            <Loading label="Loading the listed universe…" />
          ) : error && !rows.length ? (
            <div className="p-3.5"><Unavailable reason={error} onRetry={load} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse">
                <thead className="bg-[var(--ex-panel-2)]">
                  <tr>
                    <Th className="w-8"> </Th>
                    {columns.map(([key, label]) => (
                      <Th key={key} className={key === 'name' ? 'min-w-[240px]' : ''}>
                        <button onClick={() => setSorting(key)} className="inline-flex items-center gap-1 hover:text-[var(--ex-text)]">
                          {label}
                          {sort.key === key && (sort.dir === 'desc' ? <ArrowDown className="h-2.5 w-2.5" /> : <ArrowUp className="h-2.5 w-2.5" />)}
                        </button>
                      </Th>
                    ))}
                    <Th align="right">Open</Th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <tr key={`${row.market}:${row.pair || row.symbol}`} className="border-t border-[var(--ex-line)]/70 hover:bg-[var(--ex-panel-2)]/60">
                      <Td>
                        <button
                          onClick={() => toggleWatch(row.symbol)}
                          className={`grid h-6 w-6 place-items-center rounded ${watchlist.includes(row.symbol) ? 'text-[var(--ex-accent)]' : 'text-[var(--ex-faint)] hover:text-[var(--ex-text)]'}`}
                          aria-label={watchlist.includes(row.symbol) ? `Remove ${row.symbol} from watchlist` : `Add ${row.symbol} to watchlist`}
                        >
                          <Star className={`h-3.5 w-3.5 ${watchlist.includes(row.symbol) ? 'fill-current' : ''}`} />
                        </button>
                      </Td>
                      {columns.map(([key]) => {
                        if (key === 'symbol') {
                          return (
                            <Td key={key} className="font-mono font-semibold text-[var(--ex-text)]">
                              {row.symbol}
                              {row.pair && <span className="ml-1.5 text-[9px] font-normal text-[var(--ex-faint)]">{row.pair}</span>}
                            </Td>
                          );
                        }
                        if (key === 'name') return <Td key={key} className="max-w-[320px] truncate">{row.name || '—'}</Td>;
                        if (key === 'price') return <Td key={key} align="right" className="font-mono text-[var(--ex-text)]">{fmtPrice(row.price)}</Td>;
                        if (key === 'changePercent' || key === 'oneYearPercent') return <Td key={key} align="right"><Change value={row[key]} /></Td>;
                        if (key === 'change') return <Td key={key} align="right" className="font-mono">{fmtNum(row[key], 3)}</Td>;
                        if (key === 'volume') return <Td key={key} align="right" className="font-mono">{fmtCompact(row[key])}</Td>;
                        if (key === 'marketCap' || key === 'quoteVolume') return <Td key={key} align="right" className="font-mono">{fmtCompact(row[key])}</Td>;
                        if (key === 'liquidity') return <Td key={key} align="right" className="font-mono">{fmtCompact(row[key])}</Td>;
                        if (key === 'high' || key === 'low') return <Td key={key} align="right" className="font-mono">{fmtPrice(row[key])}</Td>;
                        if (key === 'sector') return <Td key={key}><span className="rounded bg-[var(--ex-panel-2)] px-1.5 py-0.5 text-[10px] text-[var(--ex-muted)]">{row.sector || '—'}</span></Td>;
                        if (key === 'chain' || key === 'dex') return <Td key={key} className="font-mono text-[10px] uppercase text-[var(--ex-muted)]">{row[key] || '—'}</Td>;
                        return <Td key={key}>{row[key] ?? '—'}</Td>;
                      })}
                      <Td align="right">
                        {row.url ? (
                          <a href={row.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--ex-info)] hover:underline">
                            DEX <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <Link to={`/app/terminal?symbol=${encodeURIComponent(terminalSymbol(row))}`} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--ex-accent)] hover:underline">
                            Chart <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visible.length && (
                <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No rows match these filters.</div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ex-line)] px-3.5 py-2.5 text-[10px] text-[var(--ex-muted)]">
            <span>Showing {visible.length.toLocaleString()} of {filtered.length.toLocaleString()} rows · never a synthetic price</span>
            {visible.length < filtered.length && (
              <button onClick={() => setLimit((n) => n + 250)} className="rounded-md border border-[var(--ex-line)] px-2.5 py-1 font-semibold text-[var(--ex-text-2)] hover:border-[var(--ex-accent)]/40">
                Show 250 more
              </button>
            )}
          </div>
        </Panel>

        <div className="grid gap-3 md:grid-cols-3">
          <Panel title="How to read this screen" className="md:col-span-2">
            <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-2">
              <p><strong className="text-[var(--ex-text-2)]">Stocks & ETFs</strong> — Nasdaq public screener, delayed. Last sale, change, volume and market cap are provider values.</p>
              <p><strong className="text-[var(--ex-text-2)]">Crypto & CEX</strong> — Binance 24h tickers. Pair volume is quoted in USDT; leveraged tokens are excluded.</p>
              <p><strong className="text-[var(--ex-text-2)]">DEX</strong> — DexScreener search across major quote assets. Liquidity, not price alone, drives the default order.</p>
              <p><strong className="text-[var(--ex-text-2)]">Bonds</strong> — Liquid bond ETFs via Yahoo quotes, used as rate/credit proxies. This is not an individual bond inventory.</p>
            </div>
          </Panel>
          <Panel title="Saved locally">
            <p className="text-xs leading-relaxed text-[var(--ex-muted)]">
              The star writes to this browser only. There is no server watchlist and no account needed.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {watchlist.length ? watchlist.map((symbol) => (
                <button key={symbol} onClick={() => toggleWatch(symbol)} className="rounded-full border border-[var(--ex-accent)]/25 bg-[var(--ex-accent)]/10 px-2 py-1 font-mono text-[10px] font-semibold text-[var(--ex-accent)]">
                  {symbol} ×
                </button>
              )) : <span className="text-[11px] text-[var(--ex-faint)]">No saved symbols yet.</span>}
            </div>
          </Panel>
        </div>
      </div>
    </MarketLabShell>
  );
}
