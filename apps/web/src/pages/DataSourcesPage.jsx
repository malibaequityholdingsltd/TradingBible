import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Clock3, Database, KeyRound, RefreshCw, ShieldCheck, Wifi } from 'lucide-react';
import { Card, GhostButton, GoldButton } from '@/components/ui-kit';
import PublicSiteShell, {
  PublicCTA, PublicNotice, PublicPageHead, PublicSection,
} from '@/components/PublicSiteShell';
import apiServerClient from '@/lib/apiServerClient';
import { DATA_SOURCES, SOURCE_RULES } from '@/lib/dataSources';

const TONE = {
  green: 'var(--ex-up)',
  blue: 'var(--ex-info)',
  amber: 'var(--ex-warning)',
  red: 'var(--ex-down)',
};

function StatusPill({ children, tone = 'amber' }) {
  const color = TONE[tone] || TONE.amber;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em]"
      style={{ color, borderColor: `color-mix(in srgb, ${color} 30%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const RUNTIME_STATUS = {
  live: { tone: 'green', label: 'Wired · configured' },
  'key-missing': { tone: 'amber', label: 'Wired · key missing' },
  'key-present-not-wired': { tone: 'blue', label: 'Key present · adapter pending' },
  'not-integrated': { tone: 'amber', label: 'Expansion slot' },
};

function runtimeStatus(provider) {
  return RUNTIME_STATUS[provider?.status] || RUNTIME_STATUS['not-integrated'];
}

function RuntimeSources() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiServerClient.fetch('/data-sources');
      const json = await res.json();
      if (!res.ok || json.available === false) throw new Error(json.reason || 'Source inventory unavailable.');
      setData(json);
    } catch (err) {
      setError(String(err?.message || 'Could not read the runtime source inventory.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const providers = useMemo(() => {
    const list = Array.isArray(data?.providers) ? [...data.providers] : [];
    return list.sort((a, b) => Number(b.wired) - Number(a.wired) || String(a.label).localeCompare(String(b.label)));
  }, [data]);

  return (
    <PublicSection
      eyebrow="Runtime inventory"
      title="What the API can see right now."
      sub="This section reads the server’s own provider manifest. It reports whether a key is present and whether an adapter is wired — never the key itself. A configured key is still not a redistribution licence."
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ex-muted)]">
          <Wifi className="h-3 w-3 text-[var(--ex-up)]" /> {data ? `${data.counts?.wired || 0} wired · ${data.counts?.configured || 0} configured` : 'reading inventory'}
        </span>
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-1.5 text-[10px] font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {loading && !data ? (
        <div className="rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-6 text-xs text-[var(--ex-muted)]">Reading the server inventory…</div>
      ) : error && !data ? (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--ex-warning)]/25 bg-[var(--ex-warning)]/10 p-4 text-xs leading-relaxed text-[var(--ex-text-2)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-warning)]" />
          <div>
            <p className="font-semibold text-[var(--ex-text)]">Runtime inventory unavailable.</p>
            <p className="mt-1">{error} The static register below still applies.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {providers.map((provider) => {
            const status = runtimeStatus(provider);
            return (
              <Card key={provider.id} className="rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border border-[var(--ex-accent)]/20 bg-[var(--ex-accent)]/[0.06] text-[var(--ex-accent)]">
                      <Database className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--ex-text)]">{provider.label}</h3>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--ex-muted)]">
                        {provider.tier} · {provider.wired ? 'adapter wired' : 'adapter pending'}
                      </p>
                    </div>
                  </div>
                  <StatusPill tone={status.tone}>{status.label}</StatusPill>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(provider.capabilities || []).map((capability) => (
                    <span key={capability} className="rounded-full border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-2 py-0.5 font-mono text-[9px] text-[var(--ex-text-2)]">{capability}</span>
                  ))}
                </div>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                    <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><Clock3 className="h-3 w-3" /> Delay</dt>
                    <dd className="mt-1 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{provider.delay}</dd>
                  </div>
                  <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                    <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><KeyRound className="h-3 w-3" /> Server key</dt>
                    <dd className="mt-1 break-words font-mono text-[10px] leading-relaxed text-[var(--ex-text-2)]">{provider.envKeys?.length ? provider.envKeys.join(', ') : 'none'}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] leading-relaxed text-[var(--ex-muted)]">{provider.note}</p>
                {provider.docs && (
                  <a href={provider.docs} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--ex-accent)] hover:underline">
                    Provider documentation <ArrowRight className="h-3 w-3" />
                  </a>
                )}
              </Card>
            );
          })}
        </div>
      )}
      {data?.note && <p className="mt-3 text-[11px] leading-relaxed text-[var(--ex-muted)]">{data.note}</p>}
    </PublicSection>
  );
}

export default function DataSourcesPage() {
  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Trust · Data sources"
        title={<>What feeds the <span className="tb-gold-text">record.</span></>}
        description="A public register of the market-data, broker-sync, calendar and fund-data sources behind TradingBible. Each entry states its coverage, status, delay and access model — including the fallbacks that are never presented as real prices."
        meta={['Source register', 'Delay shown', 'Fallbacks labelled', 'No fund NAV']}
        actions={(
          <>
            <GoldButton to="/methodology" className="justify-center">Read the methodology <ArrowRight className="h-4 w-4" /></GoldButton>
            <GhostButton to="/markets" className="justify-center">Open the markets atlas</GhostButton>
          </>
        )}
      />

      <div className="mx-auto w-full max-w-[110rem] px-5 pt-4 sm:px-8">
        <PublicNotice>
          <span className="font-semibold text-[var(--ex-text)]">A source is named, not implied.</span>{' '}
          If a page cannot name the source and timestamp behind a value, it cannot present that value as verified. Missing feeds stay unavailable, and no generated series is described as real or executable.
        </PublicNotice>
      </div>

      <RuntimeSources />

      <PublicSection
        eyebrow="The register"
        title="Every feed has a boundary."
        sub="Status is deliberately conservative. A screen existing is not evidence that a source is live, licensed or complete."
      >
        <div className="grid gap-3 lg:grid-cols-2">
          {DATA_SOURCES.map((source) => (
            <Card key={source.id} className="rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--ex-accent)]/20 bg-[var(--ex-accent)]/[0.06] text-[var(--ex-accent)]">
                    <Database className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <h2 className="text-base font-semibold text-[var(--ex-text)]">{source.name}</h2>
                </div>
                <StatusPill tone={source.tone}>{source.status}</StatusPill>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ex-text-2)]">{source.coverage}</p>
              <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                  <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><Clock3 className="h-3 w-3" aria-hidden /> Delay / state</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{source.delay}</dd>
                </div>
                <div className="rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-3 py-2">
                  <dt className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[var(--ex-muted)]"><KeyRound className="h-3 w-3" aria-hidden /> Access</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-[var(--ex-text-2)]">{source.access}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-[var(--ex-muted)]">{source.note}</p>
            </Card>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Source rules"
        title="Five rules that do not move."
        sub="These rules apply to the terminal, the journal, the public pages and the fund workspace."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {SOURCE_RULES.map((rule) => (
            <div key={rule} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-accent)]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{rule}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicSection
        eyebrow="Non-claims"
        title="What this register does not imply."
        sub="A data connection is not a partnership, a licence or a promise of execution."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            'No exchange, broker, venue or data-provider partnership is announced by a connection.',
            'No fund administrator, NAV, auditor or investor record exists behind the fund workspace.',
            'No fallback or generated series is a real price, a track record or an executable quote.',
            'No card, wallet or payment rail is live because a screen shows a balance or a card design.',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel)] p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-warning)]" aria-hidden />
              <p className="text-xs leading-relaxed text-[var(--ex-text-2)]">{item}</p>
            </div>
          ))}
        </div>
      </PublicSection>

      <PublicCTA
        eyebrow="Go deeper"
        title="Inspect the labels, not just the feed."
        body="The methodology page explains live, delayed, illustrative and proposed data. The markets atlas shows the five traded groups without inventing prices."
        primaryTo="/methodology"
        primary="Read the methodology"
        secondaryTo="/markets"
        secondary="Open the markets atlas"
      />
    </PublicSiteShell>
  );
}
