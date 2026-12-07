import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import {
  Loading, Panel, SearchInput, Select, SourceLine, StatTile, Unavailable,
} from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';
import { fmtCompact, fmtNum } from '@/lib/marketLab';

const METRICS = [
  { id: 'gdpGrowth', label: 'GDP growth', unit: '%', kind: 'signed' },
  { id: 'inflation', label: 'Inflation', unit: '%', kind: 'warm' },
  { id: 'unemployment', label: 'Unemployment', unit: '%', kind: 'warm' },
  { id: 'debt', label: 'Government debt', unit: '% GDP', kind: 'warm' },
  { id: 'gdpPerCapita', label: 'GDP per capita', unit: 'US$', kind: 'cool' },
  { id: 'population', label: 'Population', unit: '', kind: 'cool' },
];

const REGION_ORDER = [
  'North America',
  'Europe & Central Asia',
  'East Asia & Pacific',
  'South Asia',
  'Latin America & Caribbean',
  'Middle East, North Africa, Afghanistan & Pakistan',
  'Sub-Saharan Africa',
  'Unclassified',
];

function metricValue(country, metric) {
  const value = country?.[metric];
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

function metricLabel(metric, value) {
  if (value == null) return '—';
  if (metric === 'population') return fmtCompact(value);
  if (metric === 'gdpPerCapita') return `$${fmtCompact(value)}`;
  if (metric === 'debt') return `${fmtNum(value, 1)}%`;
  return `${fmtNum(value, 1)}%`;
}

function heatStyle(metric, value, allValues) {
  if (value == null) return { background: 'var(--ex-panel-2)', borderColor: 'var(--ex-line)', color: 'var(--ex-muted)' };
  if (metric === 'gdpGrowth') {
    const intensity = Math.min(0.38, 0.1 + Math.abs(value) / 22);
    return {
      background: value >= 0 ? `rgba(14,203,129,${intensity})` : `rgba(246,70,93,${intensity})`,
      borderColor: value >= 0 ? 'rgba(14,203,129,.35)' : 'rgba(246,70,93,.35)',
      color: 'var(--ex-text)',
    };
  }
  const numeric = allValues.filter((v) => v != null);
  const max = Math.max(...numeric.map((v) => Math.abs(v)), 1);
  const intensity = Math.min(0.4, 0.06 + (Math.abs(value) / max) * 0.36);
  const color = metric === 'gdpPerCapita' || metric === 'population' ? '30,144,255' : '240,185,11';
  return {
    background: `rgba(${color},${intensity})`,
    borderColor: `rgba(${color},.32)`,
    color: 'var(--ex-text)',
  };
}

export default function MarketMacroMapPage() {
  const [data, setData] = useState({ countries: [], source: '', delayed: true, indicators: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metric, setMetric] = useState('gdpGrowth');
  const [region, setRegion] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiServerClient.fetch('/macro-map');
      const json = await res.json();
      setData({
        countries: Array.isArray(json.countries) ? json.countries : [],
        source: json.source || '',
        delayed: json.delayed !== false,
        updated: json.updated || '',
        indicators: json.indicators || {},
        available: json.available !== false,
        reason: json.reason || '',
      });
      if (json.available === false) setError(json.reason || 'World Bank data unavailable.');
    } catch (err) {
      setError(String(err?.message || 'Could not reach the World Bank feed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const regions = useMemo(() => {
    const set = [...new Set(data.countries.map((c) => c.region).filter(Boolean))];
    return [...REGION_ORDER.filter((r) => set.includes(r)), ...set.filter((r) => !REGION_ORDER.includes(r))];
  }, [data.countries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.countries.filter((country) => {
      if (region !== 'all' && country.region !== region) return false;
      if (q && !`${country.name} ${country.iso2} ${country.iso3}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.countries, region, query]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const country of filtered) {
      const key = country.region || 'Unclassified';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(country);
    }
    return [...map.entries()].sort(([a], [b]) => {
      const ai = REGION_ORDER.indexOf(a);
      const bi = REGION_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [filtered]);

  const values = useMemo(() => filtered.map((c) => metricValue(c, metric)).filter((v) => v != null), [filtered, metric]);
  const sortedValues = [...values].sort((a, b) => a - b);
  const median = sortedValues.length ? sortedValues[Math.floor(sortedValues.length / 2)] : null;
  const maxCountry = filtered.reduce((best, country) => {
    const value = metricValue(country, metric);
    if (value == null) return best;
    if (!best || value > best.value) return { country, value };
    return best;
  }, null);
  const minCountry = filtered.reduce((best, country) => {
    const value = metricValue(country, metric);
    if (value == null) return best;
    if (!best || value < best.value) return { country, value };
    return best;
  }, null);
  const selectedMetric = METRICS.find((m) => m.id === metric) || METRICS[0];

  return (
    <MarketLabShell
      title="Macro map"
      description="Compare growth, inflation, unemployment, government debt, GDP per capita and population across major economies. Annual World Bank observations, colour-coded by the selected metric."
      status={data.updated ? `World Bank · updated ${data.updated}` : 'World Bank annual data'}
      actions={
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatTile label="Countries" value={String(filtered.length)} sub={`${regions.length} regions`} tone="gold" />
          <StatTile label={`Median ${selectedMetric.label}`} value={median != null ? metricLabel(metric, median) : '—'} sub="latest available observation" />
          <StatTile label="Highest" value={maxCountry ? metricLabel(metric, maxCountry.value) : '—'} sub={maxCountry?.country.name || '—'} tone="up" />
          <StatTile label="Lowest" value={minCountry ? metricLabel(metric, minCountry.value) : '—'} sub={minCountry?.country.name || '—'} tone="down" />
          <StatTile label="Coverage" value={String(values.length)} sub="countries with this metric" />
        </div>

        <Panel padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ex-line)] px-3.5 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ex-text)]">Country heat map</h2>
              <p className="mt-0.5 text-[11px] text-[var(--ex-muted)]">Click a country for its full macro snapshot.</p>
            </div>
            <SourceLine source={data.source} delayed={data.delayed !== false} count={filtered.length} />
          </div>
          <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
            <Select value={metric} onChange={setMetric} ariaLabel="Metric" options={METRICS.map((m) => ({ id: m.id, label: m.label }))} />
            <Select value={region} onChange={setRegion} ariaLabel="Region" options={[{ id: 'all', label: 'All regions' }, ...regions.map((r) => ({ id: r, label: r }))]} />
            <SearchInput value={query} onChange={setQuery} placeholder="Country or code…" />
            <div className="ml-auto flex flex-wrap items-center gap-2 text-[9px] text-[var(--ex-muted)]">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[rgba(14,203,129,.5)]" /> positive growth</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[rgba(246,70,93,.5)]" /> negative</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[rgba(240,185,11,.5)]" /> higher reading</span>
            </div>
          </div>

          {loading ? <Loading label="Loading World Bank observations…" /> : error && !data.countries.length ? <div className="p-3.5"><Unavailable reason={error} onRetry={load} /></div> : (
            <div className="grid gap-4 p-3.5">
              {grouped.map(([regionName, countries]) => (
                <section key={regionName}>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--ex-muted)]">{regionName}</h3>
                    <span className="text-[9px] text-[var(--ex-faint)]">{countries.length} economies</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                    {countries.map((country) => {
                      const value = metricValue(country, metric);
                      const style = heatStyle(metric, value, values);
                      return (
                        <button
                          key={country.iso3}
                          onClick={() => setSelected(country)}
                          style={style}
                          className="min-h-[74px] rounded-lg border p-2.5 text-left transition hover:brightness-110"
                          title={`${country.name} · ${metricLabel(metric, value)}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] opacity-80">{country.iso2}</span>
                            <span className="font-mono text-[9px] opacity-60">{country.years?.[metric] || country.year || ''}</span>
                          </div>
                          <div className="mt-1 truncate text-[11px] font-semibold">{country.name}</div>
                          <div className="mt-0.5 font-mono text-sm font-bold">{metricLabel(metric, value)}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
              {!grouped.length && <div className="px-4 py-14 text-center text-sm text-[var(--ex-muted)]">No countries match these filters.</div>}
            </div>
          )}
        </Panel>

        {selected && (
          <Panel
            title={`${selected.name} · ${selected.iso3}`}
            sub={`${selected.region} · ${selected.income}${selected.capital ? ` · ${selected.capital}` : ''}`}
            actions={<button onClick={() => setSelected(null)} className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--ex-line)] text-[var(--ex-muted)]" aria-label="Close country"><X className="h-4 w-4" /></button>}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
              {METRICS.map((m) => (
                <div key={m.id} className={`rounded-lg border p-2.5 ${m.id === metric ? 'border-[var(--ex-accent)]/35 bg-[var(--ex-accent)]/5' : 'border-[var(--ex-line)] bg-[var(--ex-panel-2)]'}`}>
                  <div className="font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]">{m.label}</div>
                  <div className="mt-1 font-mono text-base font-semibold text-[var(--ex-text)]">{metricLabel(m.id, metricValue(selected, m.id))}</div>
                  <div className="mt-0.5 text-[9px] text-[var(--ex-faint)]">{selected.years?.[m.id] ? `latest ${selected.years[m.id]}` : 'no observation'}</div>
                </div>
              ))}
            </div>
          </Panel>
        )}

        <Panel title="Coverage and interpretation">
          <div className="grid gap-2 text-xs leading-relaxed text-[var(--ex-muted)] sm:grid-cols-3">
            <p>World Bank data is annual and revised. A country card shows the latest available observation per metric, so years can differ between cards.</p>
            <p>Government debt is central government debt as a share of GDP where the World Bank publishes it. Missing readings are left blank, not estimated.</p>
            <p>Colour intensity is relative within the current view and is a reading aid, not a credit rating, growth forecast or investment recommendation.</p>
          </div>
        </Panel>
      </div>
    </MarketLabShell>
  );
}
