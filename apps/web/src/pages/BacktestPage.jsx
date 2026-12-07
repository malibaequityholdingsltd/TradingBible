import React, { useState } from 'react';
import { Play, Loader2 } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import AppLayout from '@/components/AppLayout';
import { Card, GoldButton } from '@/components/ui-kit';
import { useToast } from '@/hooks/use-toast';
import pb from '@/lib/pocketbaseClient';
import { API_SERVER_URL } from '@/lib/apiServerClient';

const input = 'w-full rounded-lg border border-[#d4af37]/15 bg-[#0f0f14] px-3 py-2.5 text-sm text-[#f5f5f7] outline-none focus:border-[#d4af37]/50 min-h-[44px]';

export default function BacktestPage() {
  const { toast } = useToast();
  const [symbol, setSymbol] = useState('BTCUSD');
  const [timeframe, setTimeframe] = useState('1d');
  const [strategy, setStrategy] = useState('sma_cross');
  const [fast, setFast] = useState('10');
  const [slow, setSlow] = useState('30');
  const [series, setSeries] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [runMeta, setRunMeta] = useState(null);

  const execute = async (closes, meta) => {
    setBusy(true);
    setResult(null);
    setRunMeta(null);
    try {
      const res = await fetch(`${API_SERVER_URL}/backtest/run`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${pb.authStore.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ closes, strategy, params: strategy === 'rsi' ? {} : { fast: Number(fast), slow: Number(slow) } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'backtest failed');
      setResult(data.result);
      setRunMeta(meta);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Backtest failed', description: e.message });
    } finally {
      setBusy(false);
    }
  };

  const runMarket = async () => {
    const clean = String(symbol || '').trim().toUpperCase();
    if (!clean) {
      toast({ variant: 'destructive', title: 'Enter a symbol', description: 'Example: BTCUSD, AAPL or EURUSD.' });
      return;
    }
    setBusy(true);
    setResult(null);
    setRunMeta(null);
    try {
      const res = await fetch(`${API_SERVER_URL}/candles?symbol=${encodeURIComponent(clean)}&interval=${encodeURIComponent(timeframe)}&limit=500`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Could not load ${clean} candles.`);
      const closes = (Array.isArray(data.candles) ? data.candles : [])
        .map((candle) => Number(candle.close))
        .filter(Number.isFinite);
      if (closes.length < 30) {
        throw new Error(data.error || `No market data returned for ${clean} ${timeframe}. Choose another symbol or try again later.`);
      }
      await execute(closes, {
        mode: 'market',
        symbol: clean,
        interval: timeframe,
        source: data.source || 'unknown',
        count: closes.length,
        delayed: data.delayed !== false,
      });
    } catch (e) {
      toast({ variant: 'destructive', title: 'No market data', description: e.message });
      setBusy(false);
    }
  };

  const runPasted = async () => {
    let closes = [];
    try {
      const parsed = JSON.parse(series);
      closes = Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
    } catch {
      closes = [];
    }
    if (closes.length < 30) {
      toast({ variant: 'destructive', title: 'Paste at least 30 closing prices as a JSON array' });
      return;
    }
    await execute(closes, { mode: 'pasted', count: closes.length, source: 'Pasted series' });
  };

  const stats = result ? [
    ['Net P&L', `$${result.netPnl?.toLocaleString()} (${result.returnPct}%)`],
    ['Trades', `${result.trades} · ${result.winRate}% win`],
    ['Profit factor', result.profitFactor],
    ['Max drawdown', `${result.maxDrawdownPct}%`],
  ] : [];

  return (
    <AppLayout title="Backtest Lab">
      <div className="tb-page">
        <Card className="p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <select className={input} value={strategy} onChange={(e) => setStrategy(e.target.value)}>
              <option value="sma_cross" className="bg-[#0f0f14]">SMA cross</option>
              <option value="rsi" className="bg-[#0f0f14]">RSI mean reversion</option>
            </select>
            {strategy === 'sma_cross' ? (
              <>
                <input className={input} type="number" min="2" value={fast} onChange={(e) => setFast(e.target.value)} placeholder="Fast SMA" />
                <input className={input} type="number" min="3" value={slow} onChange={(e) => setSlow(e.target.value)} placeholder="Slow SMA" />
              </>
            ) : <div className="col-span-2 sm:col-span-1" />}
            <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
              <input
                className={`${input} min-w-[8rem] flex-1 uppercase`}
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="BTCUSD"
                aria-label="Backtest symbol"
              />
              <select className={input} value={timeframe} onChange={(e) => setTimeframe(e.target.value)} aria-label="Backtest interval">
                <option value="1h" className="bg-[#0f0f14]">1H</option>
                <option value="1d" className="bg-[#0f0f14]">1D</option>
                <option value="1w" className="bg-[#0f0f14]">1W</option>
              </select>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <GoldButton disabled={busy} onClick={runMarket} className="!px-4 !py-2 !text-xs">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Play className="h-4 w-4" /> Run on market data</>}
            </GoldButton>
            <span className="text-xs text-[#8e8e93]">Historical closes from the labelled provider chain. No preset or generated series.</span>
          </div>
          <textarea rows="3" className={`${input} mt-3 font-mono text-xs`} value={series} onChange={(e) => setSeries(e.target.value)} placeholder='Or paste real closes JSON: [101.2, 102.5, 99.8, …]' />
          <div className="mt-3">
            <GoldButton disabled={busy} onClick={runPasted} className="!px-4 !py-2 !text-xs">Run on pasted series</GoldButton>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-[#8e8e93]">
            Backtests are hypothetical and use simulated fills. Results are not a live track record, and they exclude real slippage unless you set it in the API request.
          </p>
        </Card>

        {result && (
          <>
            {runMeta && (
              <p className="text-xs text-[#8e8e93]">
                Data: {runMeta.source} · {runMeta.mode === 'market' ? `${runMeta.symbol} ${runMeta.interval} · ${runMeta.count} closes` : `${runMeta.count} pasted closes`}
                {runMeta.mode === 'market' && runMeta.delayed ? ' · delayed/reference feed' : ''}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {stats.map(([k, v]) => (
                <Card key={k} className="p-4">
                  <div className="text-[11px] uppercase tracking-wide text-[#8e8e93]">{k}</div>
                  <div className="mt-1 font-mono text-xl font-bold text-[#f5f5f7]">{v}</div>
                </Card>
              ))}
            </div>
            <Card className="p-5">
              <div className="mb-2 text-sm font-semibold text-[#f5f5f7]">Equity curve <span className="font-normal text-[#8e8e93]">· simulated</span></div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.equity.filter((_, i) => i % 2 === 0)}>
                    <XAxis dataKey="i" hide />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: '#8e8e93', fontSize: 11 }} width={70} />
                    <Tooltip contentStyle={{ background: '#0f0f14', border: '1px solid rgba(212,175,55,0.25)', borderRadius: 12 }} />
                    <Area type="monotone" dataKey="equity" stroke="#d4af37" fill="#d4af37" fillOpacity={0.15} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-5">
              <div className="mb-2 text-sm font-semibold text-[#f5f5f7]">Recent backtest trades <span className="font-normal text-[#8e8e93]">· simulated</span></div>
              <div className="divide-y divide-white/5 font-mono text-xs">
                {(result.lastTrades || []).map((t, i) => (
                  <div key={i} className="flex justify-between gap-3 py-2">
                    <span className="text-[#8e8e93]">in {Number(t.entry).toFixed(2)} → out {Number(t.exit).toFixed(2)}{t.open ? ' (open)' : ''}</span>
                    <span className={t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>{t.pnl >= 0 ? '+' : ''}{t.pnl}</span>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
