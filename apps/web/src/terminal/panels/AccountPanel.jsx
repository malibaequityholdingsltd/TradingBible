// Account Command Center — multiple broker/prop accounts, NEVER merged.
// Each account keeps its own balance/equity/margin/drawdown/daily P&L.
// Selecting an account filters every panel; totals are shown per-account only.
import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ShieldCheck, Plug } from 'lucide-react';
import { useAccounts } from '@/hooks/useAccounts';

export default function AccountPanel({ accountId, onSelect }) {
  const { live, prop, liveTotal, propTotal, loading } = useAccounts();
  const all = [...live.map((a) => ({ ...a, kind: 'Broker' })), ...prop.map((a) => ({ ...a, kind: 'TradingBible Funded' }))];

  if (loading) return <p className="term-help term-faint py-4 text-center">Loading accounts…</p>;
  if (!all.length) {
    return (
      <div className="term-inset min-w-0 rounded-xl border border-[#0a84ff]/20 p-3">
        <p className="text-xs font-semibold text-[#f5f5f7]">No account connected</p>
        <p className="term-help term-muted mt-1 text-[10px] leading-relaxed">Connect a broker or enter a TradingBible Funded evaluation. Balances appear only from live feeds — nothing is typed in.</p>
        <Link to="/app/brokers" className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#0a84ff]/30 px-2 text-[11px] font-semibold text-[#0a84ff]">
          <Plug className="h-3.5 w-3.5" /> Connect account
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="term-inset rounded-xl border border-white/8 p-3">
          <div className="term-label term-faint">Brokers</div>
          <div className="term-data mt-1 font-mono text-lg font-bold text-[#f5f5f7]">${liveTotal.toLocaleString()}</div>
        </div>
        <div className="min-w-0 rounded-xl border border-[#0a84ff]/25 bg-[#0a84ff]/[0.06] p-3">
          <div className="term-label flex items-center gap-1 text-[#0a84ff]"><ShieldCheck className="h-3.5 w-3.5" /> Funded</div>
          <div className="term-data mt-1 font-mono text-lg font-bold text-[#f5f5f7]">${propTotal.toLocaleString()}</div>
        </div>
      </div>
      <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
        {all.map((a) => {
          const active = accountId === a.id;
          return (
            <button key={a.id} onClick={() => onSelect(active ? '' : a.id)}
              className={`term-row flex min-h-[52px] w-full min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${active ? 'term-row-active border-[#0a84ff]/55 bg-[#0a84ff]/[0.08]' : 'border-white/8 bg-black/20 hover:border-[#0a84ff]/30'}`}>
              <Landmark className="h-4 w-4 shrink-0 text-[#0a84ff]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#f5f5f7]">{a.broker || a.name || a.kind}</span>
                <span className="term-faint block text-xs">{a.kind} · {(a.status || 'pending').toUpperCase()}</span>
              </span>
              <span className="term-data shrink-0 font-mono text-sm font-semibold text-[#f5f5f7]">${Number(a.balance || 0).toLocaleString()}</span>
            </button>
          );
        })}
      </div>
      <p className="term-help term-faint">Accounts stay independent. Risk limits and P&amp;L apply per account — never merged.</p>
    </div>
  );
}
