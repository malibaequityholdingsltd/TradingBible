import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  ChartCandlestick, Grid2x2, CalendarDays, Newspaper, Briefcase, LineChart,
  Layers3, Globe2, Code2, Server, Gauge, ArrowUpRight,
} from 'lucide-react';
import PublicSiteShell from '@/components/PublicSiteShell';
import { GhostButton, Kicker } from '@/components/ui-kit';

export const MARKET_LAB_TABS = [
  { to: '/markets/screener', label: 'Screener', icon: Gauge },
  { to: '/markets/heatmaps', label: 'Heatmaps', icon: Grid2x2 },
  { to: '/markets/calendars', label: 'Calendars', icon: CalendarDays },
  { to: '/markets/news', label: 'News flow', icon: Newspaper },
  { to: '/markets/portfolios', label: 'Portfolios', icon: Briefcase },
  { to: '/markets/yield-curves', label: 'Yield curves', icon: LineChart },
  { to: '/markets/options', label: 'Options', icon: Layers3 },
  { to: '/markets/macro', label: 'Macro map', icon: Globe2 },
  { to: '/pine', label: 'Pine Lab', icon: Code2 },
  { to: '/mcp', label: 'MCP server', icon: Server },
];

export default function MarketLabShell({
  title,
  description,
  eyebrow = 'MarketLab',
  children,
  actions,
  status,
}) {
  return (
    <PublicSiteShell>
      <div className="mx-auto w-full max-w-[110rem] px-4 pb-16 pt-[calc(7rem+var(--safe-top))] sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <Kicker>{eyebrow}</Kicker>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-4xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#aeaeb2] sm:text-sm">{description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <GhostButton to="/app/terminal" className="!px-3.5 !py-2 !text-xs">
              <ChartCandlestick className="mr-1.5 h-3.5 w-3.5" /> Open terminal
            </GhostButton>
            <GhostButton to="/markets" className="!px-3.5 !py-2 !text-xs">
              Atlas <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
            </GhostButton>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#d4af37]/15 bg-black/20 px-3 py-2 text-[10px] leading-relaxed text-[#aeaeb2]">
          <span className="relative flex h-1.5 w-1.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34d399] opacity-50" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34d399]" />
          </span>
          <span className="font-mono uppercase tracking-[0.08em] text-[#d4af37]">Public market data</span>
          <span className="hidden h-3 w-px bg-white/10 sm:block" />
          <span>
            Keyless public feeds — crypto via Binance/DEX, equities and ETFs via Nasdaq, rates via US Treasury,
            macro via World Bank, headlines via Yahoo. Every panel names its source and delay.
          </span>
          {status && <span className="ml-auto font-mono uppercase tracking-[0.08em] text-[#8e8e93]">{status}</span>}
        </div>

        <nav
          className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-b border-[#d4af37]/15 pb-1"
          aria-label="MarketLab tools"
        >
          {MARKET_LAB_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) => `inline-flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-3 py-2 text-[11px] font-semibold transition ${
                  isActive
                    ? 'border-[#d4af37] text-[#f5f1e8]'
                    : 'border-transparent text-[#8e8e93] hover:text-[#f5f1e8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-5">{children}</div>
      </div>
    </PublicSiteShell>
  );
}
