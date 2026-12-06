import React, { useState } from 'react';
import { Check, Clipboard, Server, ShieldCheck, Terminal, Wifi } from 'lucide-react';
import MarketLabShell from '@/components/market-lab/MarketLabShell';
import { Panel, Pill, SourceLine } from '@/components/market-lab/MarketLabUI';
import apiServerClient from '@/lib/apiServerClient';

const CONFIG = `{
  "mcpServers": {
    "tradingbible": {
      "command": "node",
      "args": ["/absolute/path/to/TradingBible/tools/tradingbible-mcp.mjs"],
      "env": {
        "TRADINGBIBLE_API_BASE": "https://tradingbible.app/hcgi/api"
      }
    }
  }
}`;

const TOOLS = [
  ['get_quote', 'Latest reference quotes for one or more symbols.', 'Quote AAPL, BTCUSD and EURUSD'],
  ['get_candles', 'OHLCV candles for a symbol, interval and limit.', 'Get the last 200 1h BTCUSD candles'],
  ['screen_market', 'Stocks, ETFs, crypto, CEX, DEX or bond ETF rows.', 'Show the top crypto pairs by 24h volume'],
  ['get_news', 'Deduplicated Yahoo Finance headlines by category or symbol.', 'What is the market news on NVDA today?'],
  ['get_calendar', 'Economic, earnings, dividends or IPO calendar.', 'List tomorrow’s earnings'],
  ['get_yield_curve', 'US Treasury curve, history and 2s10s / 3m10y spreads.', 'Is the US yield curve inverted?'],
  ['get_options', 'Delayed chain with mid, IV and Black-Scholes Greeks.', 'Show the AAPL options chain'],
  ['get_macro', 'World Bank growth, inflation, debt and population.', 'Compare US and China GDP growth'],
];

export default function McpServerPage() {
  const [copied, setCopied] = useState('');
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState(null);

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1800);
    } catch { /* clipboard can be blocked */ }
  };

  const check = async () => {
    setChecking(true);
    setStatus(null);
    try {
      const res = await apiServerClient.fetch('/yield-curve');
      const json = await res.json();
      setStatus({
        ok: res.ok && json.available !== false,
        label: json.available === false ? (json.reason || 'Feed unavailable') : `Treasury curve ${json.asOf || ''} · ${json.curve?.length || 0} tenors`,
        source: json.source || 'us-treasury',
      });
    } catch (err) {
      setStatus({ ok: false, label: String(err?.message || 'Connection failed'), source: 'api' });
    } finally {
      setChecking(false);
    }
  };

  return (
    <MarketLabShell
      title="MCP server"
      description="Give an MCP-capable agent read-only access to the same public market feeds behind MarketLab. The server is a small stdio bridge; it has no write tools and no credentials."
      status="read-only · stdio"
      actions={
        <button onClick={check} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-2 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
          <Wifi className={`h-3.5 w-3.5 ${checking ? 'animate-pulse' : ''}`} /> Check API
        </button>
      }
    >
      <div className="grid gap-3">
        <div className="grid gap-3 md:grid-cols-3">
          <Panel title="Read-only by design">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ex-muted)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-up)]" />
              <p>Every tool calls a public GET endpoint. There are no order, wallet, journal, admin or fund tools. No API key is embedded in the server.</p>
            </div>
          </Panel>
          <Panel title="Honest sources">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ex-muted)]">
              <Server className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-info)]" />
              <p>Quotes carry a source and delay flag. The agent should repeat them; the server does not generate prices or headlines.</p>
            </div>
          </Panel>
          <Panel title="Local process">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ex-muted)]">
              <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ex-accent)]" />
              <p>The server runs on your machine and talks to the public API. It is not a hosted multi-tenant service and stores nothing.</p>
            </div>
          </Panel>
        </div>

        <Panel
          title="MCP configuration"
          sub="Standard stdio server config. Replace the path with your checkout."
          actions={<button onClick={() => copy(CONFIG, 'config')} className="inline-flex items-center gap-1 rounded-lg border border-[var(--ex-line)] px-2 py-1 text-[10px] font-semibold text-[var(--ex-text-2)]">{copied === 'config' ? <Check className="h-3 w-3 text-[var(--ex-up)]" /> : <Clipboard className="h-3 w-3" />} {copied === 'config' ? 'Copied' : 'Copy'}</button>}
        >
          <pre className="overflow-x-auto rounded-lg border border-[var(--ex-line)] bg-[var(--ex-bg)] p-3 font-mono text-[10px] leading-relaxed text-[var(--ex-text-2)]">{CONFIG}</pre>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-[var(--ex-muted)]">
            <Pill tone="gold">node 18+</Pill>
            <span>From the repo root: <code className="font-mono text-[var(--ex-text-2)]">npm run mcp:tradingbible</code></span>
            <span className="text-[var(--ex-faint)]">The API base defaults to production; override with TRADINGBIBLE_API_BASE.</span>
          </div>
        </Panel>

        <Panel title="Tools exposed" padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead className="bg-[var(--ex-panel-2)]">
                <tr>
                  <th className="px-3 py-2 text-left font-mono text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">Tool</th>
                  <th className="px-3 py-2 text-left font-mono text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">What it returns</th>
                  <th className="px-3 py-2 text-left font-mono text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-muted)]">Example ask</th>
                </tr>
              </thead>
              <tbody>
                {TOOLS.map(([name, description, example]) => (
                  <tr key={name} className="border-t border-[var(--ex-line)]/70 hover:bg-[var(--ex-panel-2)]/60">
                    <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-[var(--ex-accent)]">{name}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--ex-text-2)]">{description}</td>
                    <td className="px-3 py-2.5 text-xs italic text-[var(--ex-muted)]">“{example}”</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-3 md:grid-cols-2">
          <Panel title="API connectivity" sub="Checks the same public API base the MCP server uses">
            <SourceLine source={status?.source || 'not checked'} delayed={false} />
            {status && (
              <div className={`mt-2 rounded-lg border px-3 py-2 text-xs ${status.ok ? 'border-[var(--ex-up)]/25 bg-[var(--ex-up)]/10 text-[var(--ex-up)]' : 'border-[var(--ex-warning)]/25 bg-[var(--ex-warning)]/10 text-[var(--ex-warning)]'}`}>
                {status.label}
              </div>
            )}
            {!status && <p className="mt-2 text-xs text-[var(--ex-muted)]">Run a lightweight Treasury request to verify the public API is reachable from this browser.</p>}
          </Panel>

          <Panel title="Limits and safe use">
            <ul className="grid gap-1.5 text-xs leading-relaxed text-[var(--ex-muted)]">
              <li>• Public upstream feeds have rate limits; the MCP server does not add a queue.</li>
              <li>• Delayed feeds stay labelled delayed — an agent must not present them as real-time executable prices.</li>
              <li>• Do not point the server at a private API base with credentials unless you control that process.</li>
              <li>• MCP gives an agent tool access, not trading permission. No broker or order endpoint is exposed.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </MarketLabShell>
  );
}
