import React, { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3, BookOpen, Briefcase, CircleDollarSign, FileText, Gauge, History,
  Landmark, LayoutDashboard, Layers, Search, Settings, ShieldCheck, UserRoundCheck, Users, X,
} from 'lucide-react';
import { AtBadge, AtButton } from '@/components/AtelierUI';

export const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Command', desc: 'Fund status, open decisions and build progress.' },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase, group: 'Command', desc: 'Positions and exposure once a fund and broker exist.' },
  { id: 'risk', label: 'Risk', icon: Gauge, group: 'Command', desc: 'VaR, stress tests and limits once a book exists.' },
  { id: 'readiness', label: 'Fund build', icon: Layers, group: 'Build', desc: 'Vehicle, offering, providers and the nine live gates.' },
  { id: 'investors', label: 'Investors', icon: Users, group: 'Capital', desc: 'LP register, KYC and commitments once an offering exists.' },
  { id: 'lp', label: 'LP portal', icon: UserRoundCheck, group: 'Capital', desc: 'Investor view once capital accounts exist.' },
  { id: 'capital', label: 'Capital', icon: CircleDollarSign, group: 'Capital', desc: 'Calls, distributions and fees once a fund exists.' },
  { id: 'research', label: 'Research', icon: BookOpen, group: 'Capital', desc: 'Fund research and trade ideas once a mandate exists.' },
  { id: 'compliance', label: 'Compliance', icon: ShieldCheck, group: 'Governance', desc: 'Programme, calendar and pre-clearance once adopted.' },
  { id: 'documents', label: 'Documents', icon: FileText, group: 'Governance', desc: 'PPM, LPA, DDQ and policies once drafted.' },
  { id: 'reports', label: 'Reports', icon: BarChart3, group: 'Governance', desc: 'NAV packs and investor reports once a fund exists.' },
  { id: 'audit', label: 'Audit trail', icon: History, group: 'Governance', desc: 'Every workspace action, actor, object and timestamp.' },
  { id: 'operations', label: 'Operations', icon: Landmark, group: 'Operations', desc: 'Provider appointments, reconciliations and settlement.' },
  { id: 'team', label: 'Team', icon: Users, group: 'Operations', desc: 'Fund seats, roles and access once appointed.' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Operations', desc: 'Fund profile, proposed terms, notifications and integrations.' },
];

export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((section) => [section.id, section]));

export const NAV_GROUPS = ['Command', 'Build', 'Capital', 'Governance', 'Operations'].map((label) => ({
  label,
  items: SECTIONS.filter((section) => section.group === label),
}));

export const DEFAULT_SETTINGS = {
  fundName: 'TradingBible Capital',
  strategy: 'Global macro & systematic futures (proposed)',
  domicile: 'Not decided — Cayman Islands under consideration',
  baseCurrency: 'USD (proposed)',
  fiscalYearEnd: 'Not set',
  reportingCadence: 'Not set',
  timezone: 'America/New_York',
  managementFee: '',
  incentiveFee: '',
  hurdle: '',
  highWaterMark: false,
  crystallization: 'Not set',
  lockup: 'Not set',
  noticePeriod: 'Not set',
};

export const NOTIFICATION_DEFAULTS = {
  navStrike: false,
  riskBreach: false,
  investorDocs: false,
  complianceDue: false,
  capitalCalls: false,
  weeklyDigest: false,
};

export function fmtM(value, digits = 1) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `$${Number(value).toFixed(digits)}M`;
}

export function fmtK(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n / 1000).toFixed(1)}k`;
}

export function fmtPct(value, digits = 1, sign = true) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  return `${sign && n > 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtNum(value, digits = 0) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtQty(value) {
  if (value == null) return '—';
  const n = Number(value);
  if (Math.abs(n) >= 1000000) return `${(n / 1000000).toFixed(1)}m`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return fmtNum(n);
}

export function toneClass(value) {
  const n = Number(value) || 0;
  if (n > 0) return 'is-up';
  if (n < 0) return 'is-down';
  return 'is-muted';
}

export function initials(name = '') {
  return String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'TB';
}

export function statusTone(value = '') {
  const key = String(value).toLowerCase();
  if (/(funded|approved|active|final|ready|published|paid|closed|reconciled|complete|available)/.test(key)) return 'green';
  if (/(open|review|pending|draft|progress|onboarding|watch|scheduled|proposed|decision needed|logged|pre-launch|planning)/.test(key)) return 'amber';
  if (/(denied|expired|not appointed|not started|not applicable|not connected|breach|blocked|critical|high|none)/.test(key)) return 'red';
  if (/(restricted|legal|regulatory|audit|conduct|aml|investor)/.test(key)) return 'blue';
  return 'muted';
}

export function StatusChip({ children, tone }) {
  return <AtBadge tone={tone || statusTone(children)}>{children}</AtBadge>;
}

export function downloadCsv(filename, headers, rows) {
  const escape = (value) => {
    const text = value == null ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PageHead({ eyebrow, title, sub, actions }) {
  return (
    <header className="fp-page-head">
      <div className="fp-page-head-copy">
        {eyebrow && <div className="fp-eyebrow">{eyebrow}</div>}
        <h1 className="fp-page-title">{title}</h1>
        {sub && <p className="fp-page-sub">{sub}</p>}
      </div>
      {actions && <div className="fp-page-actions">{actions}</div>}
    </header>
  );
}

export function Panel({ id, title, sub, action, children, flush = false, className = '' }) {
  return (
    <section id={id} className={`at-card ${className}`}>
      {(title || sub || action) && (
        <div className="fp-card-head fp-card-head--pad">
          <div className="min-w-0">
            {title && <h2 className="fp-card-title">{title}</h2>}
            {sub && <p className="fp-card-sub">{sub}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={flush ? 'fp-card-pad fp-card-pad--flush' : 'fp-card-pad'}>{children}</div>
    </section>
  );
}

export function Meter({ value, tone = 'gold' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const color = tone === 'red' ? 'var(--at-red)' : tone === 'amber' ? 'var(--at-amber)' : tone === 'green' ? 'var(--at-green)' : 'var(--at-gold)';
  return (
    <div className="at-track" aria-hidden>
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative w-full sm:max-w-[230px]">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--at-mut-2)]" aria-hidden />
      <input
        className="at-input pl-8"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

export function EmptyRow({ colSpan, children = 'No records match the current filters.' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="fp-table-empty">{children}</td>
    </tr>
  );
}

export function NavChart({ series, range, onRangeChange }) {
  const gradientId = useId().replaceAll(':', '');
  const data = useMemo(() => {
    if (!series?.length) return [];
    if (range === '3M') return series.slice(-3);
    if (range === '6M') return series.slice(-6);
    if (range === 'YTD') return series.slice(12);
    if (range === '1Y') return series.slice(-12);
    return series;
  }, [range, series]);

  if (!data.length) {
    return (
      <div className="fp-chart-empty">
        <p>No NAV series exists.</p>
        <span>No fund vehicle or administrator has been appointed, so there is no NAV to chart.</span>
      </div>
    );
  }

  const width = 800;
  const height = 240;
  const pad = { left: 42, right: 12, top: 16, bottom: 28 };
  const values = data.map((point) => point.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin || 1;
  const min = rawMin - spread * 0.12;
  const max = rawMax + spread * 0.12;
  const x = (index) => pad.left + (index / Math.max(1, data.length - 1)) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - (value - min) / (max - min)) * (height - pad.top - pad.bottom);
  const points = data.map((point, index) => `${x(index)},${y(point.value)}`).join(' ');
  const area = `${pad.left},${height - pad.bottom} ${points} ${width - pad.right},${height - pad.bottom}`;
  const last = data[data.length - 1];

  return (
    <div>
      <div className="fp-chart">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`NAV series, ${range}`}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--at-mut-2)" stopOpacity="0.14" />
              <stop offset="100%" stopColor="var(--at-gold)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.2, 0.4, 0.6, 0.8].map((fraction) => (
            <line
              key={fraction}
              x1={pad.left}
              x2={width - pad.right}
              y1={pad.top + fraction * (height - pad.top - pad.bottom)}
              y2={pad.top + fraction * (height - pad.top - pad.bottom)}
              className="fp-chart-grid"
            />
          ))}
          <path d={`M ${area} Z`} fill={`url(#${gradientId})`} />
          <polyline points={points} className="fp-chart-line" />
          <circle cx={x(data.length - 1)} cy={y(last.value)} r="4" className="fp-chart-dot" />
          <text x="4" y={pad.top + 4} className="fp-chart-axis">{fmtNum(max, 0)}</text>
          <text x="4" y={height - pad.bottom} className="fp-chart-axis">{fmtNum(min, 0)}</text>
          <text x={pad.left} y={height - 8} className="fp-chart-axis">{data[0]?.date}</text>
          <text x={width - pad.right} y={height - 8} textAnchor="end" className="fp-chart-axis">{last?.date}</text>
        </svg>
      </div>
      <div className="fp-chart-meta">
        <span>NAV <strong>{fmtNum(last?.value, 1)}</strong> · {last?.date || 'No date'}</span>
        <div className="fp-range" role="tablist" aria-label="NAV range">
          {['3M', '6M', 'YTD', '1Y', 'All'].map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={range === item}
              className={range === item ? 'is-active' : ''}
              onClick={() => onRangeChange(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AllocationDonut({ items, centerValue, centerLabel }) {
  const segments = useMemo(() => {
    let running = 0;
    return items.map((item) => {
      const start = running;
      running += Number(item.value) || 0;
      return `${item.color} ${start}% ${running}%`;
    }).join(', ');
  }, [items]);

  if (!items?.length) {
    return (
      <div className="fp-chart-empty">
        <p>No allocation exists.</p>
        <span>There is no portfolio, NAV or position to allocate.</span>
      </div>
    );
  }

  return (
    <div className="fp-donut-wrap">
      <div className="fp-donut" style={{ background: `conic-gradient(${segments})` }} aria-label="Allocation mix">
        <div className="fp-donut-hole">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <div className="fp-legend">
        {items.map((item) => (
          <div key={item.label} className="fp-legend-row">
            <span className="fp-legend-dot" style={{ background: item.color }} />
            <span>{item.label}</span>
            <strong>{item.value.toFixed(1)}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LimitList({ items, max = 6 }) {
  return (
    <div className="fp-limits">
      {items.slice(0, max).map((item) => {
        const raw = item.inverse ? 100 : (Number(item.used) / Number(item.limit)) * 100;
        const pct = Math.max(0, Math.min(100, raw));
        const tone = item.inverse ? 'green' : pct >= 90 ? 'red' : pct >= 75 ? 'amber' : 'gold';
        return (
          <div key={item.label} className="fp-limit">
            <div className="fp-limit-head">
              <span className="fp-limit-label">{item.label}</span>
              <span className="fp-limit-value">{item.used}{item.unit} / {item.limit}{item.unit}</span>
            </div>
            <Meter value={pct} tone={tone} />
            <div className="fp-limit-note">{item.note}</div>
          </div>
        );
      })}
    </div>
  );
}

export function PortalSearch({ onNavigate }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const results = query.trim()
    ? SECTIONS.filter((section) => `${section.label} ${section.desc} ${section.group}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : [];

  const choose = (section) => {
    setQuery('');
    setOpen(false);
    onNavigate(section.id);
  };

  return (
    <div className="fp-search">
      <Search className="fp-search-icon h-3.5 w-3.5" aria-hidden />
      <input
        className="fp-search-input"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        placeholder="Search the fund workspace"
        aria-label="Search the fund workspace"
      />
      {open && results.length > 0 && (
        <div className="fp-search-results">
          {results.map((section) => {
            const Icon = section.icon;
            return (
              <button key={section.id} type="button" className="fp-search-result" onMouseDown={() => choose(section)}>
                <Icon className="h-3.5 w-3.5 text-[var(--at-gold)]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{section.label}</span>
                  <span className="block truncate text-[9px] text-[var(--at-mut)]">{section.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ModalShell({ title, sub, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fp-modal-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={`fp-modal ${wide ? 'fp-modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="fp-modal-head">
          <div className="min-w-0">
            <h2 className="fp-modal-title">{title}</h2>
            {sub && <p className="fp-modal-sub">{sub}</p>}
          </div>
          <button type="button" className="fp-icon-btn" onClick={onClose} aria-label="Close dialog">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="fp-modal-body">{children}</div>
        {footer && <div className="fp-modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

function Field({ field, value, onChange }) {
  const id = `fp-field-${field.name}`;
  const common = {
    id,
    name: field.name,
    className: field.type === 'textarea' ? 'at-textarea' : field.type === 'select' ? 'at-select' : 'at-input',
    value: value ?? '',
    onChange: (event) => onChange(field.name, event.target.value),
    required: Boolean(field.required),
  };
  return (
    <div className={`fp-field ${field.full ? 'fp-field--full' : ''}`}>
      <label htmlFor={id}>{field.label}{field.required ? ' *' : ''}</label>
      {field.type === 'select' ? (
        <select {...common}>
          {field.options.map((option) => {
            const valueOption = typeof option === 'string' ? option : option.value;
            const labelOption = typeof option === 'string' ? option : option.label;
            return <option key={valueOption} value={valueOption}>{labelOption}</option>;
          })}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...common} rows={3} placeholder={field.placeholder} />
      ) : (
        <input {...common} type={field.type || 'text'} placeholder={field.placeholder} step={field.step} min={field.min} />
      )}
    </div>
  );
}

export function FormModal({ title, sub, fields, initial, submitLabel = 'Save', onSubmit, onClose, wide = false }) {
  const [values, setValues] = useState(() => ({ ...initial }));
  const [error, setError] = useState('');

  const update = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  const submit = (event) => {
    event.preventDefault();
    const missing = fields.find((field) => field.required && !String(values[field.name] ?? '').trim());
    if (missing) {
      setError(`${missing.label} is required.`);
      return;
    }
    onSubmit(values);
  };

  return (
    <ModalShell
      title={title}
      sub={sub}
      onClose={onClose}
      wide={wide}
      footer={(
        <>
          <AtButton variant="quiet" onClick={onClose}>Cancel</AtButton>
          <AtButton variant="gold" type="submit" form="fp-modal-form">{submitLabel}</AtButton>
        </>
      )}
    >
      <form id="fp-modal-form" onSubmit={submit}>
        <div className="fp-settings-grid">
          {fields.map((field) => (
            <Field key={field.name} field={field} value={values[field.name]} onChange={update} />
          ))}
        </div>
        {error && <p className="mt-3 text-[10px] font-semibold text-[var(--at-red)]">{error}</p>}
      </form>
    </ModalShell>
  );
}

export function InvestorDetailModal({ investor, onClose, onNavigate, onOpenLp }) {
  if (!investor) return null;
  const rows = [
    ['Investor type', investor.type],
    ['Jurisdiction', investor.jurisdiction],
    ['Commitment', fmtM(investor.commitment)],
    ['Funded', fmtM(investor.funded)],
    ['Unfunded', fmtM(investor.unfunded)],
    ['KYC', investor.kyc],
    ['Relationship owner', investor.owner],
    ['Investor since', investor.since],
    ['Email', investor.email],
  ];
  return (
    <ModalShell
      title={investor.name}
      sub="Investor record · no live capital or personal data"
      onClose={onClose}
      footer={(
        <>
          <AtButton variant="quiet" onClick={onClose}>Close</AtButton>
          {onOpenLp && <AtButton variant="outline" onClick={() => onOpenLp(investor)}>Open LP view</AtButton>}
          <AtButton variant="outline" onClick={() => onNavigate('documents')}>Open documents</AtButton>
          <AtButton variant="gold" href={`mailto:${investor.email}`}>Email investor</AtButton>
        </>
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <StatusChip>{investor.status}</StatusChip>
        <StatusChip>{investor.kyc}</StatusChip>
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[var(--at-mut)]">{investor.id}</span>
      </div>
      <div className="grid gap-0">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 border-b border-[var(--at-line-soft)] py-2 last:border-0">
            <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--at-mut)]">{label}</span>
            <span className="text-right text-[10.5px] font-medium text-[var(--at-ink-2)]">{value}</span>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

export function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="fp-toast" role="status" aria-live="polite">
      <ShieldCheck className="fp-toast-icon h-4 w-4" aria-hidden />
      <span>{message}</span>
    </div>
  );
}


