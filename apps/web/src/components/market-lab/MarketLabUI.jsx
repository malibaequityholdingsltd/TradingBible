import React from 'react';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui-kit';
import { fmtPct } from '@/lib/marketLab';

const TONES = {
  up: 'text-[var(--ex-up)]',
  down: 'text-[var(--ex-down)]',
  muted: 'text-[var(--ex-muted)]',
  gold: 'text-[var(--ex-accent)]',
};

export function Change({ value, className = '' }) {
  const n = Number(value);
  const tone = Number.isFinite(n) ? (n >= 0 ? 'up' : 'down') : 'muted';
  return <span className={`font-mono font-semibold ${TONES[tone]} ${className}`}>{fmtPct(value)}</span>;
}

export function Pill({ tone = 'muted', children, className = '' }) {
  const map = {
    up: 'border-[var(--ex-up)]/25 bg-[var(--ex-up)]/10 text-[var(--ex-up)]',
    down: 'border-[var(--ex-down)]/25 bg-[var(--ex-down)]/10 text-[var(--ex-down)]',
    gold: 'border-[var(--ex-accent)]/25 bg-[var(--ex-accent)]/10 text-[var(--ex-accent)]',
    info: 'border-[var(--ex-info)]/25 bg-[var(--ex-info)]/10 text-[var(--ex-info)]',
    warning: 'border-[var(--ex-warning)]/25 bg-[var(--ex-warning)]/10 text-[var(--ex-warning)]',
    muted: 'border-[var(--ex-line)] bg-[var(--ex-panel-2)] text-[var(--ex-muted)]',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] ${map[tone] || map.muted} ${className}`}>
      {children}
    </span>
  );
}

export function StatTile({ label, value, sub, tone = 'default', className = '' }) {
  const color = tone === 'up' ? 'var(--ex-up)' : tone === 'down' ? 'var(--ex-down)' : tone === 'gold' ? 'var(--ex-accent)' : 'var(--ex-text)';
  return (
    <Card className={`min-w-0 p-3.5 ${className}`}>
      <div className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--ex-muted)]">{label}</div>
      <div className="mt-1 truncate font-mono text-xl font-semibold tracking-tight" style={{ color }}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[10px] text-[var(--ex-muted)]">{sub}</div>}
    </Card>
  );
}

export function Segmented({ options, value, onChange, ariaLabel = 'View' }) {
  return (
    <div className="flex overflow-x-auto rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel-2)] p-0.5 no-scrollbar" role="tablist" aria-label={ariaLabel}>
      {options.map((option) => {
        const id = option.id ?? option;
        const label = option.label ?? option;
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition ${active ? 'bg-[var(--ex-panel)] text-[var(--ex-text)] shadow-sm' : 'text-[var(--ex-muted)] hover:text-[var(--ex-text)]'}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function Toolbar({ children, className = '' }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>;
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="min-h-[34px] min-w-[150px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-3 text-xs text-[var(--ex-text)] outline-none placeholder:text-[var(--ex-faint)] focus:border-[var(--ex-accent)]/60"
    />
  );
}

export function Select({ value, onChange, options, ariaLabel = 'Filter', className = '' }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={ariaLabel}
      className={`min-h-[34px] rounded-lg border border-[var(--ex-line)] bg-[var(--ex-panel)] px-2.5 text-xs text-[var(--ex-text)] outline-none focus:border-[var(--ex-accent)]/60 ${className}`}
    >
      {options.map((option) => {
        const id = option.id ?? option;
        const label = option.label ?? option;
        return <option key={id} value={id}>{label}</option>;
      })}
    </select>
  );
}

export function Panel({ title, sub, actions, children, className = '', padded = true }) {
  return (
    <Card className={`overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ex-line)] px-3.5 py-3">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-semibold text-[var(--ex-text)]">{title}</h2>}
            {sub && <p className="mt-0.5 text-[11px] text-[var(--ex-muted)]">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={padded ? 'p-3.5' : ''}>{children}</div>
    </Card>
  );
}

export function SourceLine({ source, delayed = true, asOf, count, loading = false, className = '' }) {
  const hasRows = count == null || count > 0;
  const pending = loading && !source;
  const available = Boolean(source) && hasRows;
  return (
    <div className={`flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--ex-muted)] ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${pending ? 'animate-pulse bg-[var(--ex-accent)]' : available ? (delayed ? 'bg-[var(--ex-warning)]' : 'bg-[var(--ex-up)]') : 'bg-[var(--ex-warning)]'}`} />
        {pending ? 'connecting' : source || 'feed unavailable'}
      </span>
      {pending
        ? <Pill tone="muted">Loading</Pill>
        : available ? (delayed ? <Pill tone="warning">Delayed</Pill> : <Pill tone="up">Live</Pill>) : <Pill tone="muted">Unavailable</Pill>}
      {asOf && <span>As of {String(asOf)}</span>}
      {count != null && <span>{count} rows</span>}
    </div>
  );
}

export function Loading({ label = 'Loading market data…', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-16 text-sm text-[var(--ex-muted)] ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function Unavailable({ title = 'Feed unavailable', reason, onRetry }) {
  return (
    <div className="grid place-items-center rounded-xl border border-[var(--ex-line)] bg-[var(--ex-panel-2)] px-4 py-14 text-center">
      <div>
        <AlertTriangle className="mx-auto h-6 w-6 text-[var(--ex-warning)]" />
        <p className="mt-2 text-sm font-semibold text-[var(--ex-text)]">{title}</p>
        {reason && <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--ex-muted)]">{reason}</p>}
        {onRetry && (
          <button onClick={onRetry} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--ex-accent)]/30 px-3 py-1.5 text-xs font-semibold text-[var(--ex-accent)] hover:bg-[var(--ex-accent)]/10">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        )}
      </div>
    </div>
  );
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

export function Th({ children, align = 'left', className = '', ...rest }) {
  return (
    <th {...rest} className={`whitespace-nowrap px-2.5 py-2 ${ALIGN[align] || ALIGN.left} font-mono text-[9px] font-bold uppercase tracking-[0.09em] text-[var(--ex-text-2)] ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, align = 'left', className = '', ...rest }) {
  return <td {...rest} className={`whitespace-nowrap px-2.5 py-2 ${ALIGN[align] || ALIGN.left} text-xs text-[var(--ex-text-2)] ${className}`}>{children}</td>;
}
