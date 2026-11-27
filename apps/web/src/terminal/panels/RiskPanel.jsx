// Risk Panel — pre-order calculator. Pure math; submits nothing.
import React, { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { calcRisk, checkAccountRules } from '@/terminal/riskEngine';

const input = 'mt-1 w-full min-w-0 rounded-lg border border-[#0a84ff]/15 bg-[#0f0f14] px-2 py-2 font-mono text-[11px] text-[#f5f5f7] outline-none focus:border-[#0a84ff]/50';
const lab = 'term-faint min-w-0 text-[10px] font-semibold';

export default function RiskPanel({ price, balance = 0 }) {
  const [riskPct, setRiskPct] = useState('1');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');

  const r = useMemo(() => calcRisk({
    balance, riskPct: Number(riskPct) || 0,
    entry: Number(price) || 0, stop: Number(stop) || 0, target: Number(target) || 0,
  }), [balance, riskPct, price, stop, target]);

  const warnings = checkAccountRules({ riskPct, qty: r.qty, balance, rules: { maxRiskPct: 2 } });
  const cells = [
    ['Position size', r.qty || '—', 'text-[#f5f5f7]'],
    ['Reward : risk', r.rr || '—', 'text-[#d4af37]'],
    ['Risk amount', `-$${r.riskMoney}`, 'text-red-400'],
    ['Max loss', `-$${r.maxLoss}`, 'text-red-400'],
    ['Max gain', `+$${r.maxGain}`, 'text-emerald-400'],
    ['Stop distance', r.slDist || '—', 'text-[#f5f5f7]'],
  ];

  return (
    <div className="term-inset min-w-0 rounded-xl border border-white/8 p-3">
      <div className="term-label mb-2.5 flex items-center gap-1.5 text-[#0a84ff]">
        <ShieldAlert className="h-3.5 w-3.5" /> Risk engine
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className={lab}>Entry (live)<input className={input} value={price ?? ''} readOnly /></label>
        <label className={lab}>Balance<input className={input} value={balance} readOnly /></label>
        <label className={lab}>Risk %<input className={input} type="number" min="0" max="100" step="0.1" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} /></label>
        <label className={lab}>Stop price<input className={input} type="number" value={stop} onChange={(e) => setStop(e.target.value)} placeholder="SL price" /></label>
        <label className={`${lab} col-span-2`}>Target price<input className={input} type="number" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="TP price" /></label>
      </div>
      <div className="term-data mt-2.5 grid grid-cols-2 gap-1.5">
        {cells.map(([k, v, tone]) => (
          <div key={k} className="min-w-0 rounded-lg bg-black/25 px-2 py-1.5">
            <div className="term-faint truncate font-sans text-[9px] font-semibold uppercase tracking-wide">{k}</div>
            <div className={`mt-0.5 truncate font-mono text-[11px] font-bold ${tone}`}>{v}</div>
          </div>
        ))}
      </div>
      {warnings.map((w) => <p key={w} className="term-help mt-2 text-[#0a84ff]">⚠ {w}</p>)}
      <p className="term-help term-faint mt-2">Calculator only — orders route through your connected broker or firm.</p>
    </div>
  );
}
