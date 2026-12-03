import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowUpRight, BarChart3, Building2, Check, CheckCircle2,
  CircleDollarSign, Clock3, Download, ExternalLink, FileText, History, Landmark,
  Layers, ListChecks, LockKeyhole, Pencil, Plus, RefreshCw, ShieldCheck, Target,
  Users, Wallet, X,
} from 'lucide-react';
import { AtAlert, AtButton, AtMetric, AtTabs } from '@/components/AtelierUI';
import {
  FUND_BUILD_GATES, FUND_PROFILE, FUND_WORKSTREAMS, INTEGRATIONS, LIVE_GATES,
  OPERATING_RHYTHM, SERVICE_PROVIDERS,
} from '@/lib/fundPortalData';
import {
  DEFAULT_SETTINGS, EmptyRow, Meter, PageHead, Panel, SECTIONS, SearchInput,
  StatusChip, downloadCsv, downloadJson,
} from './FundPortalUI';

function Kpi({ icon, label, value, note, tone }) {
  return <AtMetric icon={icon} label={label} value={value} note={note} tone={tone} />;
}

function SectionIntro({ eyebrow, title, sub, actions }) {
  return <PageHead eyebrow={eyebrow} title={title} sub={sub} actions={actions} />;
}

function exportRows(filename, headers, rows) {
  downloadCsv(filename, headers, rows);
}

const NO_FUND_FACTS = [
  ['Fund vehicle', 'None formed'],
  ['AUM', 'Not applicable'],
  ['Outside capital', 'None'],
  ['Investors', 'None'],
  ['Track record', 'None'],
  ['Service providers', 'None appointed'],
];

/* ── Pre-launch empty states ───────────────────────────────────────── */

export function PreLaunchSection({
  eyebrow, title, sub, requirements = [], facts = NO_FUND_FACTS, onNavigate,
}) {
  return (
    <>
      <SectionIntro
        eyebrow={eyebrow}
        title={title}
        sub={sub}
        actions={(
          <AtButton variant="gold" iconRight={ArrowUpRight} onClick={() => onNavigate('readiness')}>
            Open fund build
          </AtButton>
        )}
      />

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <strong>No live data.</strong> TradingBible Capital has no fund vehicle, outside capital, AUM, investors, portfolio, service providers or track record. This section will remain empty until those exist. The requirements below are real; the figures are not.
      </AtAlert>

      <div className="fp-kpis">
        <Kpi icon={Building2} label="Fund vehicle" value="None" note="Not formed" tone="text-[var(--at-red)]" />
        <Kpi icon={Wallet} label="AUM" value="Not applicable" note="No fund vehicle" />
        <Kpi icon={Users} label="Investors" value="0" note="No offering" />
        <Kpi icon={ShieldCheck} label="Live gates cleared" value={`0 / ${LIVE_GATES.length}`} note="Evidence required" tone="text-[var(--at-red)]" />
        <Kpi icon={FileText} label="Fund documents" value="0" note="None drafted" />
        <Kpi icon={Landmark} label="Providers appointed" value={`0 / ${SERVICE_PROVIDERS.length}`} note="All roles open" tone="text-[var(--at-red)]" />
      </div>

      <div className="fp-grid-2">
        <Panel title="What must exist first" sub="These are real legal, regulatory and operating requirements.">
          <div className="fp-list">
            {requirements.map((item) => (
              <div key={item.title} className="fp-list-row">
                <span className="fp-list-icon"><LockKeyhole className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{item.title}</div>
                  <div className="fp-list-sub">{item.body}</div>
                </div>
                <div className="fp-list-meta"><StatusChip tone="red">Not started</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="What is true today" sub="Verified facts only. No projections.">
          <div className="fp-list">
            {facts.map(([label, value]) => (
              <div key={label} className="fp-list-row">
                <span className="fp-list-icon"><CheckCircle2 className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{label}</div>
                  <div className="fp-list-sub">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mt-3" title="Where this is tracked" sub="Every requirement is a row in the fund-build register, with an owner, evidence status and next action.">
        <div className="fp-workspace-row">
          <div>
            <strong>Nothing here is a fund, an offering or a solicitation.</strong>
            <span>The register records what has not been done. A status change in this browser does not create a legal, regulatory or investor record.</span>
          </div>
          <AtButton variant="outline" iconRight={ArrowUpRight} onClick={() => onNavigate('readiness')}>Open the register</AtButton>
        </div>
      </Panel>
    </>
  );
}

/* ── Overview ─────────────────────────────────────────────────────── */

export function OverviewSection({ onNavigate, notify, gates = FUND_BUILD_GATES }) {
  const [rhythm, setRhythm] = useState('Daily');
  const openDecisions = gates.filter((gate) => gate.status === 'Decision needed').length;
  const criticalOpen = gates.filter((gate) => gate.critical && !/complete|live|cleared/i.test(gate.status)).length;
  const notStarted = gates.filter((gate) => gate.status === 'Not started').length;
  const appointed = SERVICE_PROVIDERS.filter((provider) => provider.status !== 'Not appointed').length;

  const exportSnapshot = () => {
    downloadJson('tbc-fund-status.json', {
      generatedAt: new Date().toISOString(),
      note: 'Pre-launch fund-construction record. No fund vehicle, AUM, investor, fund document or service-provider appointment exists.',
      fund: FUND_PROFILE,
      build: {
        liveGatesCleared: 0,
        liveGatesTotal: LIVE_GATES.length,
        openDecisions,
        criticalOpen,
        notStarted,
      },
      serviceProviders: SERVICE_PROVIDERS,
      gates,
    });
    notify('Pre-launch fund status exported. No live fund record exists.');
  };

  const decisions = gates.filter((gate) => gate.status === 'Decision needed').slice(0, 6);

  return (
    <>
      <SectionIntro
        eyebrow="Pre-launch command"
        title="The fund is not live. The work is real."
        sub="This workspace records what exists and what does not. There is no fund vehicle, AUM, investor, portfolio, track record or service-provider appointment. The build register is the source of truth."
        actions={(
          <>
            <AtButton variant="outline" icon={Download} onClick={exportSnapshot}>Export status</AtButton>
            <AtButton variant="gold" iconRight={ArrowUpRight} onClick={() => onNavigate('readiness')}>Open fund build</AtButton>
          </>
        )}
      />

      <div className="fp-kpis">
        <Kpi icon={Building2} label="Fund vehicle" value="None" note="Not formed" tone="text-[var(--at-red)]" />
        <Kpi icon={Wallet} label="AUM" value="Not applicable" note="No fund vehicle" />
        <Kpi icon={Users} label="Investors" value="0" note="No offering" />
        <Kpi icon={Landmark} label="Providers appointed" value={`${appointed} / ${SERVICE_PROVIDERS.length}`} note="All roles open" tone="text-[var(--at-red)]" />
        <Kpi icon={ShieldCheck} label="Live gates cleared" value={`0 / ${LIVE_GATES.length}`} note="Evidence required" tone="text-[var(--at-red)]" />
        <Kpi icon={ListChecks} label="Open board decisions" value={openDecisions} note="No decision recorded" tone="text-[var(--at-amber)]" />
      </div>

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <strong>No fund, no AUM, no investors, no track record.</strong> TradingBible Capital is proposed. This workspace records the real legal, regulatory and operating work that has not been done. It is not an offering or a solicitation.
      </AtAlert>

      <div className="fp-grid-2">
        <Panel title="What exists today" sub="Verified facts, not projections.">
          <div className="fp-list">
            {[
              ['Manager entity', FUND_PROFILE.managerEntity],
              ['Delaware file number', FUND_PROFILE.managerFileNumber],
              ['Formed', FUND_PROFILE.managerFormed],
              ['Good standing', FUND_PROFILE.managerGoodStanding],
              ['Public platform', 'Live'],
              ['Fund vehicle', FUND_PROFILE.fundEntity],
            ].map(([label, value]) => (
              <div key={label} className="fp-list-row">
                <span className="fp-list-icon"><CheckCircle2 className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{label}</div>
                  <div className="fp-list-sub">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="What does not exist" sub="The fund stack is the bottleneck, not the interface.">
          <div className="fp-list">
            {[
              ['Fund vehicle and GP', 'No entity, tax analysis or governance pack'],
              ['Offering', 'No PPM, LPA, subscription pack or marketing perimeter'],
              ['Capital', 'No seed capital, bank account, commitments or AUM'],
              ['Providers', 'No administrator, auditor, prime broker, counsel or CCO'],
              ['Controls', 'No NAV, reconciliation, AML/KYC or compliance programme'],
              ['Evidence', 'No executed agreement, opinion, resolution or launch sign-off'],
            ].map(([label, value]) => (
              <div key={label} className="fp-list-row">
                <span className="fp-list-icon"><AlertTriangle className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{label}</div>
                  <div className="fp-list-sub">{value}</div>
                </div>
                <div className="fp-list-meta"><StatusChip tone="red">Missing</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel
        className="mt-3.5"
        title="The next real decisions"
        sub="These are board decisions, not product tasks. No decision is recorded until the board records one."
        action={<StatusChip tone="amber">{openDecisions} open</StatusChip>}
      >
        <div className="fp-list">
          {decisions.map((gate) => (
            <div key={gate.id} className="fp-list-row">
              <span className="fp-list-icon"><ListChecks className="h-3.5 w-3.5" /></span>
              <div className="fp-list-copy">
                <div className="fp-list-title">{gate.item}</div>
                <div className="fp-list-sub">{gate.next}</div>
              </div>
              <div className="fp-list-meta">
                {gate.owner}
                <div className="mt-1"><StatusChip tone="amber">Decision needed</StatusChip></div>
              </div>
            </div>
          ))}
        </div>
        <AtButton variant="outline" iconRight={ArrowUpRight} className="mt-3" onClick={() => onNavigate('readiness')}>See all build items</AtButton>
      </Panel>

      <div className="fp-grid-2 mt-3.5">
        <Panel title="Provider appointments" sub="Every role is open. No relationship exists.">
          <div className="fp-list">
            {SERVICE_PROVIDERS.map((provider) => (
              <div key={provider.id} className="fp-list-row">
                <span className="fp-list-icon"><Landmark className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy">
                  <div className="fp-list-title">{provider.role}</div>
                  <div className="fp-list-sub">{provider.note}</div>
                </div>
                <div className="fp-list-meta"><StatusChip tone="red">{provider.status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Operating rhythm" sub="A proposed operating model. Nothing here is running yet.">
          <AtTabs
            tabs={Object.keys(OPERATING_RHYTHM).map((id) => ({ id, label: id }))}
            active={rhythm}
            onChange={setRhythm}
          />
          <div className="mt-3 grid gap-2">
            {OPERATING_RHYTHM[rhythm].map((item) => (
              <div key={item} className="flex items-start gap-2 text-[10px] leading-relaxed text-[var(--at-ink-2)]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--at-gold)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 border-t border-[var(--at-line-soft)] pt-2 text-[8.5px] leading-relaxed text-[var(--at-mut)]">
            These are operating prompts, not evidence that a control exists.
          </p>
        </Panel>
      </div>

      <Panel
        title="Workspace coverage"
        sub="Every module a fund operator expects. Modules without a live fund show the real prerequisites instead of sample data."
        className="mt-3"
      >
        <div className="fp-coverage-grid">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                type="button"
                className="fp-coverage-card text-left"
                onClick={() => onNavigate(section.id)}
              >
                <span className="fp-coverage-icon"><Icon className="h-3.5 w-3.5" /></span>
                <strong>{section.label}</strong>
                <span>{section.desc}</span>
              </button>
            );
          })}
        </div>
      </Panel>
    </>
  );
}
export function OperationsSection({ notify }) {
  const exportOps = () => {
    exportRows(
      'tbc-operations-gaps.csv',
      ['Role', 'Provider', 'Status', 'Owner', 'Requirement'],
      SERVICE_PROVIDERS.map((provider) => [provider.role, provider.name, provider.status, provider.owner, provider.note]),
    );
    notify('Operations gap list exported. No provider appointment exists.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Operations"
        title="The plumbing is not connected."
        sub="No service provider has been appointed. There is no fund account, broker feed, administrator NAV, reconciliation or fee run. The table below records the real gaps."
        actions={(
          <AtButton variant="outline" icon={Download} onClick={exportOps}>Export gap list</AtButton>
        )}
      />

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <span className="font-semibold text-[var(--at-amber)]">No service provider has been appointed.</span>{' '}
        Prime broker, administrator, auditor, legal, tax and compliance roles are requirements, not live relationships.
      </AtAlert>

      <div className="fp-kpis">
        <Kpi icon={Building2} label="Providers appointed" value={`0 / ${SERVICE_PROVIDERS.length}`} note="All roles open" tone="text-[var(--at-red)]" />
        <Kpi icon={Landmark} label="Fund bank account" value="None" note="Not opened" tone="text-[var(--at-red)]" />
        <Kpi icon={CheckCircle2} label="Cash reconciliation" value="Not started" note="No broker or bank" />
        <Kpi icon={Clock3} label="NAV reconciliation" value="Not started" note="No administrator" />
        <Kpi icon={AlertTriangle} label="Open incidents" value="0" note="No operating log" />
        <Kpi icon={Wallet} label="Fund expenses" value="None" note="No fund vehicle" />
      </div>

      <div className="fp-grid-2 fp-grid-2--split">
        <Panel title="Service providers" sub="Every role is open. No shortlist decision has been recorded." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table fp-table--fluid">
              <thead><tr><th>Role</th><th>Provider</th><th>Status</th><th>Owner</th></tr></thead>
              <tbody>
                {SERVICE_PROVIDERS.map((provider) => (
                  <tr key={provider.id}>
                    <td className="is-strong">{provider.role}</td>
                    <td>{provider.name}</td>
                    <td><StatusChip tone="red">{provider.status}</StatusChip></td>
                    <td>{provider.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="What operations needs" sub="The control stack that must exist before a NAV or investor statement can be produced.">
          <div className="fp-list">
            {[
              ['Fund bank and custody accounts', 'No account has been opened.'],
              ['Administrator NAV and capital accounts', 'No administrator has been appointed.'],
              ['Prime-broker positions and cash', 'No broker relationship exists.'],
              ['Reconciliation and break management', 'No feed, SLA or owner has been agreed.'],
              ['Fee and expense policy', 'No fee terms have been approved.'],
              ['Settlement and FX controls', 'No counterparties or limits have been set.'],
            ].map(([title, sub]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><RefreshCw className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{sub}</div></div>
                <div className="fp-list-meta"><StatusChip tone="red">Not started</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Integrations" sub="No feed or provider is connected to this workspace." flush>
          <div className="fp-table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="fp-table">
              <thead><tr><th>Integration</th><th>Detail</th><th>Status</th></tr></thead>
              <tbody>
                {INTEGRATIONS.map((integration) => (
                  <tr key={integration.id}>
                    <td className="is-strong">{integration.name}</td>
                    <td>{integration.detail}</td>
                    <td><StatusChip tone="red">{integration.status}</StatusChip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Trade lifecycle" sub="The operating path that must be built and tested. None of it is running.">
          <div className="fp-list">
            {[
              ['Execute', 'Order staged and filled only through an approved broker.', 'Not started'],
              ['Confirm', 'Broker confirmation matched to the order and allocation.', 'Not started'],
              ['Allocate', 'Position and strategy tags applied under an approved policy.', 'Not started'],
              ['Settle', 'Cash and custody movement through an appointed provider.', 'Not started'],
              ['Reconcile', 'Positions, cash and NAV checked by an independent administrator.', 'Not started'],
            ].map(([title, sub, status]) => (
              <div key={title} className="fp-list-row">
                <span className="fp-list-icon"><RefreshCw className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{title}</div><div className="fp-list-sub">{sub}</div></div>
                <div className="fp-list-meta"><StatusChip tone="red">{status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
export function SettingsSection({
  settings, notifications, onSaveSettings, onToggleNotification, onResetSettings, onResetWorkspace, notify,
}) {
  const [form, setForm] = useState({ ...settings });
  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const save = () => {
    onSaveSettings(form);
    notify('Workspace settings saved to this browser. No fund term, approval or offering was created.');
  };

  const exportWorkspace = () => {
    downloadJson('tbc-fund-settings.json', {
      note: 'Pre-launch workspace configuration. No fund vehicle, approved fee term or offering exists.',
      settings: form,
      notifications,
    });
    notify('Workspace settings exported. No live fund record exists.');
  };

  return (
    <>
      <SectionIntro
        eyebrow="Settings"
        title="The fund’s proposed operating configuration."
        sub="Profile, proposed terms, notifications and integrations. No fee term is approved, no fund vehicle exists and no investor offering is live."
        actions={(
          <>
            <AtButton variant="outline" icon={RefreshCw} onClick={() => { onResetSettings(); setForm({ ...DEFAULT_SETTINGS }); notify('Workspace settings reset.'); }}>Reset settings</AtButton>
            <AtButton variant="gold" icon={Check} onClick={save}>Save changes</AtButton>
          </>
        )}
      />

      <div className="fp-grid-2">
        <Panel title="Fund profile" sub="The legal and reporting identity.">
          <div className="fp-settings-grid">
            {[
              ['fundName', 'Fund name', 'text'],
              ['strategy', 'Strategy', 'text'],
              ['domicile', 'Domicile', 'text'],
              ['baseCurrency', 'Base currency', 'text'],
              ['fiscalYearEnd', 'Fiscal year end', 'text'],
              ['reportingCadence', 'Reporting cadence', 'select'],
              ['timezone', 'Timezone', 'text'],
            ].map(([name, label, type]) => (
              <div key={name} className={`fp-field ${name === 'strategy' ? 'fp-field--full' : ''}`}>
                <label htmlFor={`settings-${name}`}>{label}</label>
                {type === 'select' ? (
                  <select id={`settings-${name}`} className="at-select" value={form[name]} onChange={(event) => update(name, event.target.value)}>
                    {['Not set', 'Monthly', 'Quarterly', 'Semi-annual'].map((item) => <option key={item}>{item}</option>)}
                  </select>
                ) : (
                  <input id={`settings-${name}`} className="at-input" value={form[name]} onChange={(event) => update(name, event.target.value)} />
                )}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Fee structure" sub="No fee terms are approved. Fields are blank until the board records a decision.">
          <div className="fp-settings-grid">
            {[
              ['managementFee', 'Management fee (%)', 0.1],
              ['incentiveFee', 'Incentive fee (%)', 1],
              ['hurdle', 'Hurdle (%)', 0.5],
            ].map(([name, label, step]) => (
              <div key={name} className="fp-field">
                <label htmlFor={`settings-${name}`}>{label}</label>
                <input id={`settings-${name}`} className="at-input" type="number" step={step} min="0" placeholder="Not set" value={form[name]} onChange={(event) => update(name, event.target.value)} />
              </div>
            ))}
            <div className="fp-field">
              <label htmlFor="settings-crystallization">Crystallization</label>
              <select id="settings-crystallization" className="at-select" value={form.crystallization} onChange={(event) => update('crystallization', event.target.value)}>
                {['Not set', 'Annual', 'Quarterly', 'Monthly'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="fp-field">
              <label htmlFor="settings-lockup">Lock-up</label>
              <input id="settings-lockup" className="at-input" placeholder="Not set" value={form.lockup} onChange={(event) => update('lockup', event.target.value)} />
            </div>
            <div className="fp-field">
              <label htmlFor="settings-notice">Notice period</label>
              <input id="settings-notice" className="at-input" placeholder="Not set" value={form.noticePeriod} onChange={(event) => update('noticePeriod', event.target.value)} />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[var(--at-line-soft)] bg-[var(--at-soft)] p-3">
            <div>
              <div className="text-[10px] font-semibold text-[var(--at-ink)]">High-water mark</div>
              <div className="text-[8.5px] text-[var(--at-mut)]">Not approved</div>
            </div>
            <button type="button" className={`fp-switch ${form.highWaterMark ? 'is-on' : ''}`} aria-label="Toggle high-water mark" aria-pressed={form.highWaterMark} onClick={() => update('highWaterMark', !form.highWaterMark)} />
          </div>
          <p className="mt-2 text-[8.5px] leading-relaxed text-[var(--at-mut)]">Do not enter proposed economics as if they were agreed. No PPM, LPA or side letter exists.</p>
        </Panel>
      </div>

      <div className="fp-grid-2">
        <Panel title="Notifications" sub="Workspace preferences. No live alert is configured.">
          <div className="grid gap-0">
            {[
              ['navStrike', 'NAV strike', 'When a monthly NAV is marked by an administrator.'],
              ['riskBreach', 'Risk breach', 'When a limit reaches its watch threshold.'],
              ['investorDocs', 'Investor documents', 'When a subscription pack changes state.'],
              ['complianceDue', 'Compliance due date', 'When a calendar item is close.'],
              ['capitalCalls', 'Capital calls', 'When a call is issued or funded.'],
              ['weeklyDigest', 'Weekly digest', 'A Monday summary of the desk.'],
            ].map(([key, title, sub]) => (
              <div key={key} className="fp-check-row">
                <div className="fp-check-copy"><strong>{title}</strong><span>{sub}</span></div>
                <button type="button" className={`fp-switch ${notifications[key] ? 'is-on' : ''}`} aria-label={`Toggle ${title}`} aria-pressed={Boolean(notifications[key])} onClick={() => onToggleNotification(key)} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Integrations" sub="Honest connection status.">
          <div className="fp-list">
            {INTEGRATIONS.map((integration) => (
              <div key={integration.id} className="fp-list-row">
                <span className="fp-list-icon"><ExternalLink className="h-3.5 w-3.5" /></span>
                <div className="fp-list-copy"><div className="fp-list-title">{integration.name}</div><div className="fp-list-sub">{integration.detail}</div></div>
                <div className="fp-list-meta"><StatusChip>{integration.status}</StatusChip></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Browser-local workspace" sub="Build edits, settings and audit events persist in this browser only." className="mt-3">
        <div className="fp-workspace-row">
          <div>
            <strong>Local planning data</strong>
            <span>Build rows, settings and audit events persist in this browser. No investor, position, document, fund account or live record is stored. Clearing them does not touch any server or real record.</span>
          </div>
          <AtButton
            variant="outline"
            icon={RefreshCw}
            onClick={() => {
              if (window.confirm('Reset every local edit in this browser back to the pre-launch register?')) {
                onResetWorkspace();
              }
            }}
          >
            Reset local workspace
          </AtButton>
        </div>
      </Panel>

      <Panel title="Legal record" sub="The facts the interface must never blur." className="mt-3">
        <div className="grid gap-0 sm:grid-cols-2">
          {[
            ['Legal name', FUND_PROFILE.legalName],
            ['Status', FUND_PROFILE.status],
            ['Manager entity', FUND_PROFILE.managerEntity],
            ['Delaware file number', FUND_PROFILE.managerFileNumber],
            ['Fund vehicle', FUND_PROFILE.fundEntity],
            ['Domicile', FUND_PROFILE.domicile],
            ['Inception', FUND_PROFILE.inception],
            ['AUM', FUND_PROFILE.aum],
            ['Administrator', FUND_PROFILE.administrator],
            ['Auditor', FUND_PROFILE.auditor],
            ['Prime broker', FUND_PROFILE.primeBroker],
            ['Track record', FUND_PROFILE.trackRecord],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 border-b border-[var(--at-line-soft)] py-2 sm:odd:pr-4 sm:even:pl-4">
              <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--at-mut)]">{label}</span>
              <span className="text-right text-[10px] font-semibold text-[var(--at-ink-2)]">{value}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <AtButton variant="outline" icon={Download} onClick={exportWorkspace}>Export workspace</AtButton>
          <AtButton variant="quiet" icon={ArrowUpRight} to="/hedge-funds">Open public page</AtButton>
        </div>
        <p className="mt-3 text-[8.5px] leading-relaxed text-[var(--at-mut)]">
          TradingBible Capital is proposed. It has no fund vehicle, outside capital, AUM, audited track record or investor offering. This portal is a pre-launch planning workspace, not a solicitation.
        </p>
      </Panel>
    </>
  );
}

/* ── Fund construction ─────────────────────────────────────────────── */

const BUILD_ICONS = {
  vehicle: Building2,
  offering: FileText,
  mandate: Target,
  providers: Users,
  regulatory: ShieldCheck,
  operations: Landmark,
  capital: CircleDollarSign,
  reporting: BarChart3,
  evidence: CheckCircle2,
};

function buildProgress(rows) {
  const points = rows.reduce((total, gate) => {
    if (gate.status === 'In progress') return total + 25;
    if (gate.status === 'Decision needed') return total + 10;
    return total;
  }, 0);
  return Math.round(points / Math.max(1, rows.length));
}

export function ReadinessSection({ gates = FUND_BUILD_GATES, onEditGate, onNavigate, notify }) {
  const [query, setQuery] = useState('');
  const [stream, setStream] = useState('all');
  const [status, setStatus] = useState('all');
  const [criticalOnly, setCriticalOnly] = useState(false);

  const items = gates?.length ? gates : FUND_BUILD_GATES;
  const liveCleared = items.filter((gate) => /complete|live|cleared/i.test(gate.status)).length;
  const decisions = items.filter((gate) => gate.status === 'Decision needed').length;
  const blocked = items.filter((gate) => gate.status === 'Blocked').length;
  const inProgress = items.filter((gate) => gate.status === 'In progress').length;
  const notStarted = items.filter((gate) => gate.status === 'Not started').length;
  const criticalOpen = items.filter((gate) => gate.critical && !/complete|live|cleared/i.test(gate.status)).length;
  const overall = buildProgress(items);

  const streamStats = useMemo(() => FUND_WORKSTREAMS.map((workstream) => {
    const rows = items.filter((gate) => gate.workstream === workstream.id);
    return {
      ...workstream,
      total: rows.length,
      open: rows.filter((gate) => !/complete|live|cleared/i.test(gate.status)).length,
      notStarted: rows.filter((gate) => gate.status === 'Not started').length,
      progress: buildProgress(rows),
    };
  }), [items]);

  const filtered = useMemo(() => items.filter((gate) => {
    if (stream !== 'all' && gate.workstream !== stream) return false;
    if (status !== 'all' && gate.status !== status) return false;
    if (criticalOnly && !gate.critical) return false;
    const haystack = `${gate.item} ${gate.owner} ${gate.evidence} ${gate.next} ${gate.target}`.toLowerCase();
    return !query.trim() || haystack.includes(query.trim().toLowerCase());
  }), [criticalOnly, items, query, status, stream]);

  const exportRegister = () => {
    exportRows(
      'tbc-fund-build-register.csv',
      ['Workstream', 'Work item', 'Status', 'Critical', 'Owner', 'Evidence', 'Next action', 'Target'],
      items.map((gate) => [
        FUND_WORKSTREAMS.find((workstream) => workstream.id === gate.workstream)?.label || gate.workstream,
        gate.item,
        gate.status,
        gate.critical ? 'Yes' : 'No',
        gate.owner,
        gate.evidence,
        gate.next,
        gate.target,
      ]),
    );
    notify('Fund-build register exported. This is a planning record, not a legal or regulatory filing.');
  };

  const exportReport = () => {
    downloadJson('tbc-fund-build-report.json', {
      generatedAt: new Date().toISOString(),
      status: 'Pre-launch planning record',
      liveGatesCleared: liveCleared,
      liveGatesTotal: LIVE_GATES.length,
      note: 'No fund vehicle, licence, service-provider appointment or capital commitment is live.',
      workstreams: streamStats,
      items,
      liveGates: LIVE_GATES,
    });
    notify('Fund-build report exported. It records open work, not approvals.');
  };

  return (
    <>
      <PageHead
        eyebrow="Fund construction"
        title="A fund is a stack of promises, controls and evidence."
        sub="The portal is built. The fund is not. This register tracks the real legal, regulatory, fiduciary and operating work that must be completed before outside capital can be accepted."
        actions={(
          <>
            <AtButton size="sm" variant="outline" icon={Download} onClick={exportRegister}>CSV</AtButton>
            <AtButton size="sm" variant="outline" icon={FileText} onClick={exportReport}>Build report</AtButton>
            <AtButton size="sm" variant="gold" icon={Plus} onClick={() => onEditGate(null)}>Log work item</AtButton>
          </>
        )}
      />

      <AtAlert icon={AlertTriangle} tone="amber" className="mb-3">
        <strong>Zero of {LIVE_GATES.length} live gates are cleared.</strong> No fund entity, offering document, licence, administrator, auditor, prime broker, bank account or outside capital exists. This workspace is a planning tool, not a fund, an offering or a solicitation.
      </AtAlert>

      <div className="fp-kpis">
        <Kpi icon={ShieldCheck} label="Live gates cleared" value={`${liveCleared} / ${LIVE_GATES.length}`} note="Evidence required" tone="text-[var(--at-red)]" />
        <Kpi icon={ListChecks} label="Open board decisions" value={decisions} note="No decision recorded" tone="text-[var(--at-amber)]" />
        <Kpi icon={AlertTriangle} label="Critical-path open" value={criticalOpen} note="Must clear before launch" tone="text-[var(--at-red)]" />
        <Kpi icon={Clock3} label="In progress" value={inProgress} note="Draft work only" />
        <Kpi icon={CheckCircle2} label="Not started" value={notStarted} note="Open work" />
        <Kpi icon={Layers} label="Build items" value={items.length} note={`${blocked} blocked`} />
      </div>

      <Panel
        title="The fund stack"
        sub={`Register progress is ${overall}% across the pre-launch plan. That is not launch readiness. Select a workstream to filter the register.`}
        action={<StatusChip tone="amber">Not a live fund</StatusChip>}
      >
        <div className="fp-build-grid">
          {streamStats.map((workstream) => {
            const Icon = BUILD_ICONS[workstream.id] || Layers;
            const active = stream === workstream.id;
            return (
              <button
                key={workstream.id}
                type="button"
                className={`fp-build-card ${active ? 'is-active' : ''}`}
                onClick={() => setStream(active ? 'all' : workstream.id)}
                aria-pressed={active}
              >
                <span className="fp-build-icon"><Icon className="h-4 w-4" aria-hidden /></span>
                <span className="fp-build-copy">
                  <strong>{workstream.label}</strong>
                  <span>{workstream.open} open · {workstream.total} items</span>
                </span>
                <Meter value={workstream.progress} tone={workstream.progress > 0 ? 'amber' : 'gold'} />
                <span className="fp-build-foot">{workstream.progress}% planning · {workstream.notStarted} not started</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="fp-grid-2 fp-grid-2--even mt-3.5">
        <Panel title="Nine live gates" sub="A gate clears only when the evidence exists, not when a row is marked complete.">
          <div className="fp-gate-list">
            {LIVE_GATES.map((gate, index) => (
              <div key={gate.id} className="fp-gate-row">
                <span className="fp-gate-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="fp-gate-copy">
                  <strong>{gate.label}</strong>
                  <span>{gate.detail}</span>
                </span>
                <StatusChip tone="red">Not cleared</StatusChip>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="What the next real decision is" sub="Technology is not the bottleneck. The perimeter is.">
          <div className="fp-build-order">
            {[
              ['01', 'Choose the vehicle and domicile', 'Fund entity, GP, tax treatment and investor perimeter.'],
              ['02', 'Appoint counsel and compliance', 'PPM, LPA, subscriptions and the registration/exemption analysis.'],
              ['03', 'Appoint the operating stack', 'Administrator, auditor, prime broker, bank, tax and insurance.'],
              ['04', 'Prove the controls', 'Seed capital, NAV, reconciliation, reporting and a launch attestation.'],
            ].map(([step, title, copy]) => (
              <div key={step} className="fp-order-row">
                <span className="fp-order-step">{step}</span>
                <span>
                  <strong>{title}</strong>
                  <span>{copy}</span>
                </span>
              </div>
            ))}
          </div>
          <AtButton variant="outline" iconRight={ArrowUpRight} className="mt-3" onClick={() => onNavigate('documents')}>
            Open the document room
          </AtButton>
        </Panel>
      </div>

      <Panel
        className="mt-3.5"
        title="Build register"
        sub="Every row is open work. Status changes are browser-local planning edits and do not create legal, regulatory or investor evidence."
        action={<StatusChip>{filtered.length} shown</StatusChip>}
      >
        <div className="fp-filterbar">
          <SearchInput value={query} onChange={setQuery} placeholder="Search the build register" />
          <select className="at-select" value={stream} onChange={(event) => setStream(event.target.value)} aria-label="Filter by workstream">
            <option value="all">All workstreams</option>
            {FUND_WORKSTREAMS.map((workstream) => <option key={workstream.id} value={workstream.id}>{workstream.label}</option>)}
          </select>
          <select className="at-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="Decision needed">Decision needed</option>
            <option value="In progress">In progress</option>
            <option value="Not started">Not started</option>
            <option value="Blocked">Blocked</option>
          </select>
          <button
            type="button"
            className={`fp-filter-toggle ${criticalOnly ? 'is-active' : ''}`}
            onClick={() => setCriticalOnly((current) => !current)}
            aria-pressed={criticalOnly}
          >
            <AlertTriangle className="h-3 w-3" aria-hidden />
            Critical only
          </button>
        </div>

        <div className="fp-table-wrap">
          <table className="fp-table fp-table--compact fp-table--build">
            <thead>
              <tr>
                <th>Workstream</th>
                <th>Work item</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Evidence today</th>
                <th>Next action</th>
                <th>Target</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={8}>No build items match the current filters.</EmptyRow>}
              {filtered.map((gate) => {
                const workstream = FUND_WORKSTREAMS.find((item) => item.id === gate.workstream);
                return (
                  <tr key={gate.id}>
                    <td className="is-muted">{workstream?.short || gate.workstream}</td>
                    <td>
                      <span className="is-strong">{gate.item}</span>
                      {gate.critical && <span className="fp-critical-flag">Critical</span>}
                    </td>
                    <td><StatusChip>{gate.status}</StatusChip></td>
                    <td>{gate.owner}</td>
                    <td className="is-muted fp-build-evidence">{gate.evidence}</td>
                    <td className="fp-build-next">{gate.next}</td>
                    <td className="is-muted">{gate.target}</td>
                    <td>
                      <AtButton size="sm" variant="quiet" icon={Pencil} onClick={() => onEditGate(gate)} aria-label={`Edit ${gate.item}`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/* ── Audit trail ──────────────────────────────────────────────────── */

function auditTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || '—';
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function AuditTrailSection({ events = [], onInspect, notify }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState('all');

  const categories = useMemo(() => Array.from(new Set(events.map((event) => event.category))).sort(), [events]);
  const filtered = useMemo(() => events.filter((event) => {
    if (category !== 'all' && event.category !== category) return false;
    if (severity !== 'all' && event.severity !== severity) return false;
    const haystack = `${event.actor} ${event.role} ${event.action} ${event.object} ${event.detail}`.toLowerCase();
    return !query.trim() || haystack.includes(query.trim().toLowerCase());
  }), [category, events, query, severity]);

  const actors = new Set(events.map((event) => event.actor)).size;
  const warnings = events.filter((event) => event.severity !== 'info').length;
  const latest = events[0]?.time;

  const exportLog = () => {
    exportRows(
      'tbc-audit-trail.csv',
      ['Time', 'Actor', 'Role', 'Category', 'Action', 'Object', 'Detail', 'Severity'],
      events.map((event) => [event.time, event.actor, event.role, event.category, event.action, event.object, event.detail, event.severity]),
    );
    notify('Audit log exported. It is browser-local and not tamper-evident.');
  };

  const exportJson = () => {
    downloadJson('tbc-audit-trail.json', {
      generatedAt: new Date().toISOString(),
      status: 'Browser-local audit log',
      note: 'Browser-local events. No server-side retention, cryptographic chain or regulator-ready evidence.',
      events,
    });
    notify('Audit log exported as JSON.');
  };

  return (
    <>
      <PageHead
        eyebrow="Audit trail"
        title="Every workspace action should leave a trail."
        sub="This log records actions taken in the browser workspace. It is deliberately visible so the pre-launch work can be inspected."
        actions={(
          <>
            <AtButton size="sm" variant="outline" icon={Download} onClick={exportLog}>CSV</AtButton>
            <AtButton size="sm" variant="outline" icon={FileText} onClick={exportJson}>JSON</AtButton>
          </>
        )}
      />

      <AtAlert icon={ShieldCheck} tone="amber" className="mb-3">
        <strong>Local workspace log.</strong> Events live in this browser only. There is no server-side retention, cryptographic hash chain, NTP-synchronised clock, access control or regulator-ready evidence. A production audit trail is a separate controlled system.
      </AtAlert>

      <div className="fp-kpis">
        <Kpi icon={History} label="Recorded events" value={events.length} note="Browser-local" />
        <Kpi icon={Users} label="Actors" value={actors} note="Workspace identities" />
        <Kpi icon={Layers} label="Categories" value={categories.length} note="Across the workspace" />
        <Kpi icon={AlertTriangle} label="Warnings" value={warnings} note="Local severity" tone={warnings > 0 ? 'text-[var(--at-amber)]' : ''} />
        <Kpi icon={Clock3} label="Latest event" value={latest ? auditTime(latest) : '—'} note="Local timestamp" />
        <Kpi icon={ShieldCheck} label="Retention" value="Session" note="No server store" />
      </div>

      <Panel
        title="Event log"
        sub="Filter, inspect and export. Every row is a workspace event, not a live fund record."
        action={<StatusChip>{filtered.length} shown</StatusChip>}
      >
        <div className="fp-filterbar">
          <SearchInput value={query} onChange={setQuery} placeholder="Search actor, action or object" />
          <select className="at-select" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter audit category">
            <option value="all">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select className="at-select" value={severity} onChange={(event) => setSeverity(event.target.value)} aria-label="Filter audit severity">
            <option value="all">All severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="high">High</option>
          </select>
        </div>

        <div className="fp-table-wrap">
          <table className="fp-table fp-table--compact fp-table--audit">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Category</th>
                <th>Action</th>
                <th>Object</th>
                <th>Severity</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <EmptyRow colSpan={7}>No events match the current filters.</EmptyRow>}
              {filtered.map((event) => (
                <tr key={event.id}>
                  <td className="is-muted fp-audit-time">{auditTime(event.time)}</td>
                  <td>
                    <span className="is-strong">{event.actor}</span>
                    <span className="block text-[8px] text-[var(--at-mut)]">{event.role}</span>
                  </td>
                  <td className="is-muted">{event.category}</td>
                  <td className="is-strong">{event.action}</td>
                  <td className="is-muted">{event.object}</td>
                  <td><StatusChip>{event.severity}</StatusChip></td>
                  <td>
                    <AtButton size="sm" variant="quiet" iconRight={ArrowUpRight} onClick={() => onInspect(event)}>Inspect</AtButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="fp-grid-2 fp-grid-2--even mt-3.5">
        <Panel title="What this log proves" sub="A useful local record, not a regulated record.">
          <div className="fp-audit-standard">
            <div><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /><span>Actions are captured with actor, object, category, severity and local time.</span></div>
            <div><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /><span>The log can be filtered, inspected and exported for review.</span></div>
            <div><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /><span>Workspace edits persist in this browser so the planning record can be inspected.</span></div>
          </div>
        </Panel>
        <Panel title="What it does not prove" sub="Do not use this as compliance evidence.">
          <div className="fp-audit-standard fp-audit-standard--limits">
            <div><X className="h-3.5 w-3.5" aria-hidden /><span>No server-side retention, backup, legal hold or access control.</span></div>
            <div><X className="h-3.5 w-3.5" aria-hidden /><span>No cryptographic chain, trusted timestamp or tamper evidence.</span></div>
            <div><X className="h-3.5 w-3.5" aria-hidden /><span>No regulator, administrator, auditor or investor has reviewed it.</span></div>
          </div>
        </Panel>
      </div>
    </>
  );
}
