import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plug, Check, RefreshCw, CreditCard, Crown, ArrowRight, Building2, Wallet, Search, KeyRound, X } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { GoldButton, GhostButton } from '@/components/ui-kit';
import { PLANS, fmtMoney, translatePlan, BROKER_REGISTRY, PROP_FIRM_REGISTRY, CONNECTION_TYPES, getProviderById } from '@/lib/mockData';
import pb from '@/lib/pocketbaseClient';
import { API_SERVER_URL } from '@/lib/apiServerClient';
import { connectBroker, disconnectBroker, resyncBrokerAccount, syncAllBrokers } from '@/lib/brokerSync';
import { useAuth } from '@/hooks/useAuth';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/hooks/useWallet';
import { openCheckout, getSubscription, switchPlan } from '@/lib/stripe';
import Footer from '@/components/Footer';
import PublicSiteShell, { PublicPageHead } from '@/components/PublicSiteShell';
import { TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { homeRouteForUser } from '@/lib/homeRoute';

// Keep this list aligned with the backend adapters in apps/api/src/routes/brokers.js.
// Providers without an adapter stay visible but cannot open a dead-end connect flow.
const LIVE_BROKER_ADAPTERS = new Set(['binance', 'bybit', 'okx']);

function timeAgo(iso, t) {
  if (!iso) return '—';
  const diff = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diff < 1) return t ? t('bro.justNow') : 'just now';
  if (diff < 60) return t ? t('bro.minAgo', { n: diff }) : `${diff} min ago`;
  return t ? t('bro.hrAgo', { n: Math.round(diff / 60) }) : `${Math.round(diff / 60)}h ago`;
}

// User-facing connection label. Internal method names (oauth/bridge/adapter)
  // are never shown in the portal — users see what they can do, nothing else.
  function connectionLabel(connectionType) {
    if (connectionType === 'api_key') return 'API key';
    if (connectionType === 'oauth') return 'OAuth';
    if (connectionType === 'mt5_bridge') return 'MT5 Bridge';
    if (connectionType === 'account_login') return 'Account login';
    return 'Coming soon';
  }

  // ── Connect Broker page: only providers with a live backend adapter sync.
  // Never asks for broker passwords, never scrapes login pages, no external
  // login links or faked pending flows — unavailable providers say so honestly.
  export function BrokersPage() {
    const { user } = useAuth();
    const { t } = useI18n();
    const { toast } = useToast();
    const [connected, setConnected] = useState([]);
    const [providers, setProviders] = useState([]);
    const [busy, setBusy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(null);
    const [apiKey, setApiKey] = useState('');
    const [apiSecret, setApiSecret] = useState('');
    const [passphrase, setPassphrase] = useState('');
    const [label, setLabel] = useState('');
    const [refLinks, setRefLinks] = useState({});

    const load = async () => {
      if (!user?.id) { setConnected([]); setLoading(false); return; }
      try {
        const items = await pb.collection('broker_accounts').getFullList({
          filter: `owner = "${user.id}"`,
          sort: '-created',
        });
        setConnected(items);
      } catch { /* ignore */ } finally { setLoading(false); }
    };
    useEffect(() => { load(); }, [user?.id]);
    useEffect(() => {
      setProviders([...BROKER_REGISTRY, ...PROP_FIRM_REGISTRY]);
      fetch(`${API_SERVER_URL}/brokers/links`).then((r) => r.json()).then((d) => setRefLinks(d.links || {})).catch(() => {});
    }, []);

    const filtered = useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return providers;
      return providers.filter((p) => `${p.name} ${p.kind} ${p.notes || ''}`.toLowerCase().includes(q));
    }, [providers, query]);

const forex = filtered.filter((p) => p.kind?.toLowerCase().includes('forex') || p.kind?.toLowerCase().includes('cfd') || p.kind?.toLowerCase().includes('multi-asset'));
  const stocks = filtered.filter((p) => p.kind?.toLowerCase().includes('stock') || p.kind?.toLowerCase().includes('future'));
  const crypto = filtered.filter((p) => p.kind?.toLowerCase().includes('crypto'));

  const totalBalance = connected.reduce((s, c) => s + Number(c.balance || 0), 0);

  const openConnect = (p) => {
    setSelected(p);
    setApiKey('');
    setApiSecret('');
    setPassphrase('');
    setLabel(p.name);
  };

  const submitApiKey = async () => {
    if (!selected || !user) return;
    const needsPassphrase = selected.supportsPassphrase || selected.connectionType === 'mt5_bridge';
    const needsSecret = selected.connectionType !== 'mt5_bridge';
    
    if (!apiKey.trim() || (needsSecret && !apiSecret.trim())) {
      toast({ variant: 'destructive', title: 'Key required', description: needsSecret ? 'Paste a read-only API key + secret. No passwords.' : 'Enter your MT5 account number and password.' });
      return;
    }
    if (needsPassphrase && !passphrase.trim()) {
      toast({ variant: 'destructive', title: 'Passphrase required', description: selected.connectionType === 'mt5_bridge' ? 'MT5 server is required.' : 'OKX/KuCoin needs the API passphrase too.' });
      return;
    }
    setBusy(`connect:${selected.id}`);
    try {
      await connectBroker({ id: selected.id, name: selected.name }, user.id, 'live', {
        apiKey: apiKey.trim(), apiSecret: needsSecret ? apiSecret.trim() : undefined,
        passphrase: needsPassphrase ? passphrase.trim() : undefined,
        label: label.trim() || selected.name,
      });
      setSelected(null);
      await load();
      toast({ title: `${selected.name} — connected`, description: 'Live-tested before storing. Balances arrive from the feed only.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Connection test failed', description: err?.message || 'Try again' });
    } finally { setBusy(null); }
  };

  const resync = async (acct) => {
    setBusy(`resync:${acct.id}`);
    try {
      const r = await resyncBrokerAccount(acct.id);
      await load();
      if (r?.ok) toast({ title: `${acct.broker} — resynced`, description: r.added ? `${r.added} new fills` : 'Balances up to date' });
      else toast({ variant: 'destructive', title: 'Sync needs attention', description: r?.error || `Couldn't sync ${acct.broker} — coming soon` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Resync failed', description: err?.message || 'Try again' });
    } finally { setBusy(null); }
  };

  const syncAll = async () => {
    setBusy('sync:all');
    try {
      const r = await syncAllBrokers(user?.id);
      await load();
      toast({ title: 'Sync complete', description: `${r.accounts || 0} providers • ${r.added || 0} new fills` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Sync failed', description: err?.message || 'Try again' });
    } finally { setBusy(null); }
  };

  const disconnect = async (acct) => {
    if (!window.confirm(`Disconnect ${acct.broker}? This removes the connection and deletes its stored keys.`)) return;
    setBusy(`disconnect:${acct.id}`);
    try {
      await disconnectBroker(acct.id);
      await load();
      toast({ title: `${acct.broker} — disconnected` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Disconnect failed', description: err?.message || 'Try again' });
    } finally { setBusy(null); }
  };

  const Grid = ({ list }) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((p) => {
        const acct = connected.find((c) => String(c.broker || '').toLowerCase() === String(p.name).toLowerCase());
        const on = acct?.status === 'synced';
        const pending = acct && acct?.status !== 'synced';
        const canConnect = LIVE_BROKER_ADAPTERS.has(String(p.id).toLowerCase()) || Boolean(acct);
        return (
          <div key={p.id} className="tb-card tb-card-hover flex flex-col p-5">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {p.logo ? (
                  <img src={p.logo} alt={p.name} className="h-11 w-11 rounded-xl object-contain" />
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold" style={{ background: `${p.color}22`, color: p.color }}>{p.tag}</div>
                )}
                {acct && (
                  <span title={on ? 'Connected' : 'Pending'} className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-[#0f0f14] ${on ? 'bg-emerald-400' : 'bg-[#d4af37] animate-pulse'}`} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-[#f5f5f7]">{p.name}</div>
                <div className="truncate text-xs text-[#8e8e93]">{p.kind} • {connectionLabel(p.connectionType)}</div>
              </div>
              {acct && (
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${on ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#d4af37]/15 text-[#d4af37]'}`}>
                  {on ? 'Connected' : (acct.status || 'Pending')}
                </span>
              )}
            </div>
            <p className="mt-3 line-clamp-2 min-h-[2rem] text-xs leading-relaxed text-[#8e8e93]">
              {canConnect ? (p.notes || p.blurb || 'Live sync available.') : 'Read-only sync is not live for this provider yet.'}
            </p>
            {acct ? (
              <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="truncate font-mono text-lg font-semibold text-[#f5f5f7]">{fmtMoney(acct.balance || 0)}</div>
                  <div className="shrink-0 text-[11px] text-[#8e8e93]">{timeAgo(acct.lastSync, t)}</div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <GhostButton disabled={busy === `resync:${acct.id}`} onClick={() => resync(acct)} className="!min-h-[40px] !px-2 !py-2 !text-xs">
                    {busy === `resync:${acct.id}` ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Resync
                  </GhostButton>
                  <button disabled={busy === `disconnect:${acct.id}`} onClick={() => disconnect(acct)} className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-red-500/35 px-2 py-2 text-xs text-red-400 transition hover:bg-red-500/10 disabled:opacity-60">
                    Disconnect
                  </button>
                </div>
                {pending && <div className="text-[11px] text-[#d4af37]">Pending — coming soon.</div>}
              </div>
            ) : p.connectionType === 'native' ? (
              <Link to="/app/challenges" className="mt-3 block rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/[0.06] py-2.5 text-center text-sm font-semibold text-[#d4af37] transition hover:bg-[#d4af37]/[0.12]">
                View program
              </Link>
            ) : !canConnect ? (
              <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-center text-xs text-[#8e8e93]">
                Adapter not live yet
              </div>
            ) : (
              <>
                <GoldButton onClick={() => openConnect(p)} className="mt-3 w-full !rounded-lg !py-2.5 !text-sm !font-medium">
                  <Plug className="h-4 w-4" /> Connect
                </GoldButton>
                {refLinks[p.id] && (
                  <a href={refLinks[p.id]} target="_blank" rel="noopener noreferrer sponsored" className="mt-2 block text-center text-xs font-semibold text-[#d4af37] hover:underline">
                    Open account ↗
                  </a>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <AppLayout title={t('nav.brokers')}>
      <div className="tb-page">
        <div className="tb-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search broker — Exness, HFM, IBKR, Alpaca, Deriv…" className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-9 pr-3 text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/60" />
          </div>
          <div className="flex items-center gap-2 text-xs text-[#8e8e93]">
            <GhostButton onClick={syncAll} disabled={busy === 'sync:all' || !connected.length} className="!min-h-[36px] !px-3 !py-1.5 !text-xs">
              {busy === 'sync:all' ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Sync all
            </GhostButton>
          </div>
        </div>
        {connected.length > 0 && (
          <div className="tb-card flex flex-wrap items-center gap-4 p-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#8e8e93]"><Wallet className="h-4 w-4 text-[#d4af37]" /> Total portfolio</div>
            <div className="font-mono text-xl font-bold text-[#f5f5f7]">{fmtMoney(totalBalance)}</div>
            <div className="text-xs text-[#8e8e93]">{connected.length} connected • equity/positions arrive from live feeds only</div>
          </div>
        )}
        <div className="mb-3 mt-6 flex items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#d4af37]/12 text-[#d4af37]"><Building2 className="h-4 w-4" /></span>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#f5f5f7]">Forex &amp; CFD</h3>
          <span className="h-px flex-1 bg-gradient-to-r from-[#d4af37]/30 to-transparent" />
          <span className="rounded-full border border-[#d4af37]/25 px-2 py-0.5 font-mono text-[11px] text-[#d4af37]">{forex.length}</span>
        </div>
        <Grid list={forex} />
        <div className="mb-3 mt-8 flex items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#d4af37]/12 text-[#d4af37]"><Wallet className="h-4 w-4" /></span>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#f5f5f7]">Stocks</h3>
          <span className="h-px flex-1 bg-gradient-to-r from-[#d4af37]/30 to-transparent" />
          <span className="rounded-full border border-[#d4af37]/25 px-2 py-0.5 font-mono text-[11px] text-[#d4af37]">{stocks.length}</span>
        </div>
        <Grid list={stocks} />
        <div className="mb-3 mt-8 flex items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#d4af37]/12 text-[#d4af37]"><KeyRound className="h-4 w-4" /></span>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#f5f5f7]">Crypto</h3>
          <span className="h-px flex-1 bg-gradient-to-r from-[#d4af37]/30 to-transparent" />
          <span className="rounded-full border border-[#d4af37]/25 px-2 py-0.5 font-mono text-[11px] text-[#d4af37]">{crypto.length}</span>
        </div>
        <Grid list={crypto} />
        <p className="mt-6 text-xs leading-relaxed text-[#6e6e73]">Your keys are encrypted and stored securely. Read-only by default — the app never places trades or withdraws funds.</p>
      </div>
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setSelected(null)}>
          <div className="tb-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f5f5f7]"><Plug className="h-4 w-4 text-[#d4af37]" /> Connect {selected.name}</h3>
              <button onClick={() => setSelected(null)} className="rounded-full p-1.5 text-[#8e8e93] hover:bg-white/5" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs leading-relaxed text-[#8e8e93]">{selected.setup}</p>
            {(selected.connectionType === 'api_key' || selected.connectionType === 'mt5_bridge') ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/[0.06] p-3 text-xs leading-relaxed text-[#c7c7cc]">
                  {selected.connectionType === 'mt5_bridge' ? (
                    <>MT5 Bridge required. Configure <b>MT_BRIDGE_URL</b> and <b>MT_BRIDGE_TOKEN</b> in your environment. Demo accounts are blocked — only live/funded MT5 accounts can connect.</>
                  ) : (
                    <>Create a <b>read-only</b> key in your broker account → API Management (no withdrawals, no futures unless needed). Paste key + secret here — it is tested once, then stored encrypted. We never ask for your broker password.</>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#8e8e93]">Label</label>
                  <input value={label} onChange={(e) => setLabel(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/60" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#8e8e93]">API key</label>
                  <input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={selected.connectionType === 'mt5_bridge' ? 'MT5 Account Number' : 'Read-only API key'} className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/60" />
                </div>
                {selected.connectionType !== 'mt5_bridge' && (
                  <div>
                    <label className="mb-1 block text-xs text-[#8e8e93]">API secret / Password</label>
                    <input value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} type="password" placeholder={selected.connectionType === 'mt5_bridge' ? 'MT5 Password' : 'API secret (never stored in plaintext)'} className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/60" />
                  </div>
                )}
                {(selected.supportsPassphrase || selected.connectionType === 'mt5_bridge') && (
                  <div>
                    <label className="mb-1 block text-xs text-[#8e8e93]">Passphrase / Server</label>
                    <input value={passphrase} onChange={(e) => setPassphrase(e.target.value)} type="password" placeholder={selected.connectionType === 'mt5_bridge' ? 'MT5 Server' : 'API passphrase (OKX/KuCoin shows it once at creation)'} className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/60" />
                  </div>
                )}
                <GoldButton disabled={busy === `connect:${selected.id}`} onClick={submitApiKey} className="w-full">
                  {busy === `connect:${selected.id}` ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Test &amp; connect
                </GoldButton>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-[#c7c7cc]">
                  <span className="text-[#d4af37]">Coming soon</span> — {selected.name} sync isn't available yet. What it will need: {selected.authType}
                </div>
                <GoldButton disabled className="w-full opacity-60">
                  <Plug className="h-4 w-4" /> Coming soon
                </GoldButton>
              </div>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}

export function PricingPage() {
  const { user, isAuthed, updateProfile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const homeTo = homeRouteForUser(isAuthed ? user : null);
  const [busy, setBusy] = useState(null);
  const [hasSub, setHasSub] = useState(false);
  const [annual, setAnnual] = useState(false);
  const { ledger, payWithWallet } = useWallet();
  const walletBalance = ledger?.balances?.USD || 0;
  const currentPlan = String(user?.plan || '').toLowerCase();
  const isPremium = ['premium', 'pro', 'elite', 'professional', 'teams'].includes(currentPlan);

  useEffect(() => {
    if (!isAuthed) return;
    getSubscription().then((s) => setHasSub(Boolean(s?.id))).catch(() => setHasSub(false));
  }, [isAuthed]);

  const planAction = async (kind, plan) => {
    const checkoutPlan = plan.id === 'premium' && annual ? 'premium_annual' : plan.id;
    const key = kind === 'wallet' ? `wallet-${plan.id}` : plan.id;
    setBusy(key);
    try {
      if (kind === 'wallet') {
        await payWithWallet(plan.id, 'month');
        await updateProfile({ plan: plan.id });
        toast({ title: t('bill.payWallet'), description: plan.name });
      } else if (hasSub) {
        await switchPlan(checkoutPlan);
        await updateProfile({ plan: plan.id });
        toast({ title: t('c.done'), description: t('bill.switchTo', { name: plan.name }) });
      } else {
        await openCheckout(checkoutPlan);
      }
    } catch (err) {
      toast({ variant: 'destructive', title: t('c.error'), description: err?.message || t('c.retry') });
    } finally { setBusy(null); }
  };

  return (
    <PublicSiteShell>
      <PublicPageHead
        eyebrow="Pricing · Free + Premium"
        title={<>Start free. <span className="tb-gold-text">Go Premium when you're ready.</span></>}
        description="One free account. One simple Premium plan at $19.99/month, or $199/year. Premium includes every core trading feature; enterprise API and white-label licensing are separate."
        meta={['No card for free account', '14-day Premium guarantee', 'Cancel anytime']}
      >
        {isAuthed && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/20 bg-[#d4af37]/[0.05] px-4 py-1.5 text-sm text-[#8e8e93]">{t('bill.walletBalance')} <span className="font-mono font-bold text-[#f5f5f7]">${walletBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span></p>
        )}
      </PublicPageHead>
      <div className="relative mx-auto w-full max-w-[110rem] px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-6 flex justify-center">
          <div className="inline-flex rounded-xl border border-[#d4af37]/20 bg-[#0a0a0f]/50 p-1" role="group" aria-label="Premium billing period">
            <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)} className={`min-h-[40px] rounded-lg px-4 text-xs font-bold transition ${!annual ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>Monthly · $19.99</button>
            <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)} className={`min-h-[40px] rounded-lg px-4 text-xs font-bold transition ${annual ? 'bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-[#0a0a0f]' : 'text-[#8e8e93] hover:text-[#f5f5f7]'}`}>Annual · $199 <span className="font-medium opacity-70">save $40.88</span></button>
          </div>
        </div>
        <h2 className="mb-4 text-center font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#8e8e93]">Plans at a glance</h2>
        <div id="plans" className="mx-auto grid w-full max-w-4xl scroll-mt-28 items-stretch gap-5 md:grid-cols-2 lg:gap-6">
          {PLANS.map((raw) => {
            const p = translatePlan(t, raw);
            const free = p.id === 'free';
            const freeCurrent = isAuthed && !isPremium;
            const premiumCurrent = isAuthed && ['premium', 'pro'].includes(currentPlan);
            const priceLabel = free ? 'Free' : annual ? `$${p.annualPrice}` : `$${p.price}`;
            const periodLabel = free ? p.period : annual ? p.annualPeriod : p.period;
            return (
              <div key={p.id} className={`price-card group relative flex flex-col overflow-hidden rounded-3xl border p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-300 hover:-translate-y-1.5 sm:p-8 ${p.highlight ? 'price-card-pop border-[#d4af37]/60 bg-gradient-to-b from-[#d4af37]/[0.14] via-[#121209] to-[#0f0f14] shadow-[0_32px_90px_-28px_rgba(212,175,55,0.5)]' : 'border-white/[0.07] bg-white/[0.02] backdrop-blur-md hover:border-white/[0.14] hover:shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)]'}`}>
                {p.highlight && (
                  <>
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#e8c95a] to-transparent" />
                    <div aria-hidden className="pointer-events-none absolute inset-0 tb-art-halo" style={{ background: 'radial-gradient(ellipse 70% 35% at 50% 0%, color-mix(in srgb, var(--tb-gold, #d4af37) 14%, transparent), transparent)' }} />
                    <div className="absolute right-5 top-5 rounded-full bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0a0a0f] shadow-[0_6px_18px_-6px_rgba(212,175,55,0.7)]">{t('misc.popular')}</div>
                  </>
                )}
                <div className="relative flex items-center gap-3.5">
                  <img src={p.logo} alt={`${p.name} plan logo`} className="h-12 w-12 rounded-2xl object-contain ring-1 ring-[#d4af37]/25 shadow-[0_8px_20px_-8px_rgba(212,175,55,0.4)]" />
                  <div>
                    <h3 className="text-lg font-bold tracking-tight text-[#f5f5f7]">{p.name}</h3>
                    <p className="mt-0.5 text-xs leading-snug text-[#8e8e93]">{p.tagline}</p>
                  </div>
                </div>
                <div className="relative mt-6 flex items-end gap-2">
                  <span className="font-mono text-[2.75rem] font-bold leading-none tracking-tight tb-gold-text drop-shadow-[0_2px_16px_rgba(212,175,55,0.3)]">{priceLabel}</span>
                  <span className="mb-2 text-sm text-[#8e8e93]">/{periodLabel}</span>
                </div>
                {!free && annual && <p className="relative mt-2 text-[11px] font-semibold text-[#34d399]">Annual billing · equivalent to $16.58/month</p>}
                {free && <p className="relative mt-2 text-[11px] text-[#8e8e93]">No card required. Premium can be added at any time.</p>}
                <div className="relative my-6 h-px bg-gradient-to-r from-[#d4af37]/30 via-[#d4af37]/10 to-transparent" />
                <ul className="relative flex-1 space-y-3 text-sm text-[#c7c7cc]">{p.features.map(f => <li key={f} className="flex gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#d4af37]/25 bg-[#d4af37]/12"><Check className="h-3 w-3 text-[#e8c95a]" /></span><span className="leading-snug">{f}</span></li>)}</ul>
                {free ? (
                  <div className="mt-7">
                    {freeCurrent ? (
                      <div className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 text-sm font-bold text-emerald-400"><Check className="h-4 w-4" /> {t('bill.currentPlanBadge', null, 'Current plan')}</div>
                    ) : isAuthed ? (
                      <div className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/10 text-sm font-semibold text-[#8e8e93]">Included with Premium</div>
                    ) : (
                      <Link to="/signup" className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/25 text-sm font-bold text-[#f5f5f7] transition hover:border-[#d4af37]/60 hover:bg-[#d4af37]/[0.06]">{p.cta} <ArrowRight className="h-4 w-4" /></Link>
                    )}
                  </div>
                ) : (
                  <div className="mt-7 grid gap-2">
                    {premiumCurrent ? (
                      <div className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 text-sm font-bold text-emerald-400"><Check className="h-4 w-4" /> {t('bill.currentPlanBadge', null, 'Current plan')}</div>
                    ) : !isAuthed ? (
                      <Link to="/signup" className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-sm font-bold text-[#0a0a0f] shadow-[0_8px_28px_-8px_rgba(212,175,55,0.6)] transition hover:opacity-90 active:scale-[0.98]">{p.cta} <ArrowRight className="h-4 w-4" /></Link>
                    ) : hasSub ? (
                      <button disabled={!!busy} onClick={() => planAction('switch', p)} className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/30 text-sm font-bold text-[#f5f5f7] transition hover:border-[#d4af37]/60 disabled:opacity-60">{busy === p.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} {t('bill.switchTo', { name: p.name })}</button>
                    ) : (
                      <button disabled={!!busy} onClick={() => planAction('checkout', p)} className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f4e6a8] to-[#c99a25] text-sm font-bold text-[#0a0a0f] shadow-[0_8px_28px_-8px_rgba(212,175,55,0.6)] transition hover:opacity-90 active:scale-[0.98] disabled:opacity-60">{busy === p.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} {p.cta}</button>
                    )}
                    {isAuthed && !premiumCurrent && !annual && (
                      <button disabled={!!busy || walletBalance < p.price} onClick={() => planAction('wallet', p)} title={walletBalance < p.price ? t('bill.lowBalance', null, 'Insufficient wallet balance') : ''} className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 text-xs font-semibold text-[#c7c7cc] transition hover:border-[#d4af37]/40 hover:text-[#f5f5f7] disabled:opacity-40">{busy === `wallet-${p.id}` ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />} {t('bill.payWallet', null, 'Pay with wallet')}</button>
                    )}
                    {annual && <p className="text-center text-[10px] leading-relaxed text-[#8e8e93]">Annual billing is card-only. Monthly Premium can also be paid from your USD wallet.</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mx-auto mt-12 max-w-2xl text-center">
          <div aria-hidden className="mx-auto mb-5 h-px w-24 bg-gradient-to-r from-transparent via-[#d4af37]/40 to-transparent" />
          <p className="text-xs leading-relaxed text-[#6e6e73]">Every first Premium payment is covered by a 14-day money-back guarantee. Cancel anytime from your profile — you keep access until the end of your billing period. Academy tuition is separate. Enterprise API, market-data licences and white-label deployment are quoted separately.</p>
        </div>
      </div>
    </PublicSiteShell>
  );
}
