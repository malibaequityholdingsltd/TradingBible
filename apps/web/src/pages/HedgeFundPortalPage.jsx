import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Bell, Building2, ChevronRight, Download, Menu, ShieldCheck, X,
} from 'lucide-react';
import { AtBadge, AtButton } from '@/components/AtelierUI';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { displayInitial, displayName } from '@/lib/displayName';
import {
  FUND_BUILD_GATES, FUND_PROFILE, FUND_WORKSTREAMS,
} from '@/lib/fundPortalData';
import {
  DEFAULT_SETTINGS, FormModal, ModalShell, NAV_GROUPS, NOTIFICATION_DEFAULTS,
  PortalSearch, SECTION_BY_ID, Toast, downloadJson,
} from '@/components/fund-portal/FundPortalUI';
import {
  AuditTrailSection, OperationsSection, OverviewSection, PreLaunchSection,
  ReadinessSection, SettingsSection,
} from '@/components/fund-portal/FundPortalSections';
import '@/styles/fund-portal.css';

const clone = (value) => JSON.parse(JSON.stringify(value));
const STORAGE_PREFIX = 'tbc-fund-portal-v2';

function usePersistentState(key, initial) {
  const storageKey = `${STORAGE_PREFIX}:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // Storage can be unavailable in private browsing. The workspace still works in memory.
    }
  }, [storageKey, value]);

  return [value, setValue];
}

const PRELAUNCH_CONTENT = {
  portfolio: {
    eyebrow: 'Portfolio',
    title: 'No portfolio exists.',
    sub: 'There is no fund vehicle, broker account, capital or position. This page will stay empty until a mandate, risk framework, execution stack and prime broker exist.',
    requirements: [
      { title: 'Formal investment mandate', body: 'Strategy, universe, constraints and capacity must be approved.' },
      { title: 'Risk framework and limits', body: 'Hard and soft limits, escalation and independent oversight must be adopted.' },
      { title: 'Order management and execution', body: 'An approved OMS/EMS and allocation policy must be selected and tested.' },
      { title: 'Prime broker and custodian', body: 'Financing, custody, margin and counterparty terms must be executed.' },
      { title: 'Trading authority and broker list', body: 'Delegation, permitted instruments and broker approvals must be documented.' },
      { title: 'Valuation policy', body: 'Independent price sources and fair-value procedures must be approved.' },
    ],
  },
  risk: {
    eyebrow: 'Risk',
    title: 'No risk book exists.',
    sub: 'There are no positions, no VaR, no stress results and no limit utilisation. A risk engine cannot be run against a fund that does not exist.',
    requirements: [
      { title: 'Approved risk framework', body: 'Risk appetite, limits, owners and escalation paths must be adopted.' },
      { title: 'VaR and stress methodology', body: 'Models, parameters, data sources and independent validation must be documented.' },
      { title: 'Risk committee', body: 'Quorum, minutes, conflicts and escalation must be defined.' },
      { title: 'Position and exposure data', body: 'A broker and administrator feed must be connected and reconciled.' },
      { title: 'Limit monitoring', body: 'Pre-trade and post-trade controls must be tested with evidence.' },
      { title: 'Liquidity and concentration analysis', body: 'Liquidity horizons and concentration limits must be approved.' },
    ],
  },
  investors: {
    eyebrow: 'Investors',
    title: 'No investors exist.',
    sub: 'There is no offering, PPM, LPA, subscription pack, eligibility analysis or investor register. No outside capital has been accepted.',
    requirements: [
      { title: 'Private placement memorandum', body: 'Counsel must draft and approve the offering document.' },
      { title: 'Fund agreement and subscription pack', body: 'LPA, subscription, tax and AML documents must be final.' },
      { title: 'Investor eligibility and marketing perimeter', body: 'Permitted investors and communications must be mapped by jurisdiction.' },
      { title: 'AML / KYC and sanctions screening', body: 'CDD, EDD, screening and recordkeeping must be operational.' },
      { title: 'Placement or distribution decision', body: 'Direct, placement-agent or platform route must be approved.' },
      { title: 'Investor register and CRM', body: 'A controlled register and relationship record must be established.' },
    ],
  },
  lp: {
    eyebrow: 'LP portal',
    title: 'No LP accounts exist.',
    sub: 'There are no capital accounts, statements, documents or authenticated investor users. The LP view cannot open until a fund and administrator exist.',
    requirements: [
      { title: 'Fund vehicle and LP agreement', body: 'The fund and its governing agreement must be executed.' },
      { title: 'Administrator and capital accounts', body: 'An independent administrator must maintain NAV and capital accounts.' },
      { title: 'Authenticated LP access', body: 'MFA, role entitlements and access reviews must be built and tested.' },
      { title: 'Capital-account statements', body: 'Statement formats, approval and delivery controls must be agreed.' },
      { title: 'Document acknowledgement workflow', body: 'Access, acknowledgement and retention rules must be defined.' },
      { title: 'Request and redemption workflow', body: 'Submission, review, approval and audit controls must be built.' },
    ],
  },
  capital: {
    eyebrow: 'Capital',
    title: 'No capital exists.',
    sub: 'There are no commitments, bank accounts, capital calls, distributions or approved fees. No outside capital has been raised or received.',
    requirements: [
      { title: 'Seed capital decision', body: 'Amount, source and evidence must be approved by the board.' },
      { title: 'Operating and subscription bank accounts', body: 'Banking partners and onboarding must be completed.' },
      { title: 'Capital call and distribution mechanics', body: 'Notices, funding windows, defaults and reconciliations must be documented.' },
      { title: 'Fee waterfall and expense policy', body: 'Management, incentive, hurdle and crystallization terms must be approved.' },
      { title: 'FX and settlement arrangements', body: 'Permitted currencies, counterparties and limits must be set.' },
      { title: 'Treasury and payment controls', body: 'Dual control, approvals and liquidity buffers must be tested.' },
    ],
  },
  research: {
    eyebrow: 'Research',
    title: 'No fund research exists.',
    sub: 'No research note, trade idea or macro dashboard has been published by the fund. There is no research policy, restricted list or market-data licence.',
    requirements: [
      { title: 'Research policy and source hierarchy', body: 'Source quality, provenance and correction rules must be adopted.' },
      { title: 'Publication review and conflicts', body: 'Pre-approval, fair presentation and conflict controls must be documented.' },
      { title: 'Restricted list and pre-clearance', body: 'A controlled list and personal-trading workflow must be operational.' },
      { title: 'Market-data licences', body: 'Every feed and display right must be licensed and recorded.' },
      { title: 'Research archive and retention', body: 'Notes, versions and evidence must be retained under a policy.' },
      { title: 'Investment committee link', body: 'Research must connect to decisions, positions and reviews.' },
    ],
  },
  compliance: {
    eyebrow: 'Compliance',
    title: 'No compliance programme exists.',
    sub: 'There is no registration or exemption analysis, AML/KYC programme, sanctions screening, code of ethics, compliance manual or filings calendar.',
    requirements: [
      { title: 'Adviser registration or exemption', body: 'A written US and local regulatory perimeter analysis is required.' },
      { title: 'AML / KYC programme', body: 'Risk-based CDD, EDD and recordkeeping must be adopted.' },
      { title: 'Sanctions and PEP screening', body: 'A screening provider, controls and escalation must be selected.' },
      { title: 'Code of ethics and personal trading', body: 'The code and attestation cycle must be adopted.' },
      { title: 'Compliance manual and testing plan', body: 'Procedures, testing calendar and evidence standards must be written.' },
      { title: 'Regulatory filings calendar', body: 'Applicable filings, owners and deadlines must be mapped.' },
    ],
  },
  documents: {
    eyebrow: 'Documents',
    title: 'No fund documents exist.',
    sub: 'There is no PPM, LPA, subscription agreement, side letter, DDQ or audited financial statement. The rows below are requirements, not drafts.',
    facts: [
      ['PPM', 'Not drafted'],
      ['LPA / fund agreement', 'Not drafted'],
      ['Subscription agreement', 'Not drafted'],
      ['Side-letter policy', 'Not drafted'],
      ['DDQ', 'Not drafted'],
      ['Audited financial statements', 'Not applicable'],
    ],
    requirements: [
      { title: 'Private placement memorandum', body: 'Counsel must draft, review and approve the offering document.' },
      { title: 'Limited partnership / fund agreement', body: 'Economics, governance, LPAC and redemption terms must be negotiated.' },
      { title: 'Subscription and onboarding pack', body: 'Subscription, tax, AML and eligibility documents must be final.' },
      { title: 'Side-letter policy and templates', body: 'Most-favoured-nation and fee-break rules must be approved.' },
      { title: 'Due diligence questionnaire', body: 'A complete, evidence-backed DDQ must be prepared.' },
      { title: 'Audited financial statements', body: 'An auditor must be appointed and the first audit completed.' },
    ],
  },
  reports: {
    eyebrow: 'Reports',
    title: 'No fund reports exist.',
    sub: 'There is no NAV, investor letter, quarterly report, audit or tax reporting. No administrator has been appointed to produce them.',
    facts: [
      ['NAV', 'Not calculated'],
      ['Monthly investor letter', 'Not produced'],
      ['Quarterly report', 'Not produced'],
      ['Annual audit', 'Not started'],
      ['Investor tax reporting', 'Not started'],
      ['Administrator', 'Not appointed'],
    ],
    requirements: [
      { title: 'Fund accounting and NAV policy', body: 'Strike calendar, price sources, accruals and sign-off must be agreed.' },
      { title: 'Administrator NAV pack', body: 'An independent administrator must produce and approve the pack.' },
      { title: 'Monthly investor letter', body: 'Review, approval and distribution controls must be set.' },
      { title: 'Quarterly investor report', body: 'Attribution, risk and portfolio commentary must be defined.' },
      { title: 'Annual audit', body: 'An auditor must be appointed and the first audit completed.' },
      { title: 'Investor tax reporting', body: 'K-1 or equivalent obligations must be mapped by investor type.' },
    ],
  },
  team: {
    eyebrow: 'Team & access',
    title: 'No fund team exists.',
    sub: 'No fund seats, roles or access have been appointed. The Delaware holding company has statutory officers only; there is no fund CCO, CFO, COO or investment team.',
    facts: [
      ['Fund appointments', 'None'],
      ['Manager entity', FUND_PROFILE.managerEntity],
      ['Fund CCO', 'Not appointed'],
      ['Fund CFO / COO', 'Not appointed'],
      ['Fund investment team', 'Not appointed'],
      ['LP data room', 'Not connected'],
    ],
    requirements: [
      { title: 'Fund governance and board', body: 'Directors, delegations and fund resolutions must be adopted.' },
      { title: 'Chief Compliance Officer', body: 'The CCO role, independence and authority must be defined.' },
      { title: 'CFO / COO', body: 'Fund finance and operating ownership must be appointed.' },
      { title: 'Investment team and delegation', body: 'Roles, authorities and conflicts must be documented.' },
      { title: 'Access control and MFA', body: 'Seat entitlements and authentication must be built and tested.' },
      { title: 'Conflicts and outside activities', body: 'A policy and disclosure process must be adopted.' },
    ],
  },
};

export default function HedgeFundPortalPage() {
  const { '*': section } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const activeId = SECTION_BY_ID[section] ? section : 'overview';
  const active = SECTION_BY_ID[activeId] || SECTION_BY_ID.overview;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null);
  const [settings, setSettings] = usePersistentState('settings', DEFAULT_SETTINGS);
  const [notifications, setNotifications] = usePersistentState('notifications', NOTIFICATION_DEFAULTS);
  const [gates, setGates] = usePersistentState('buildGates', FUND_BUILD_GATES);
  const [auditEvents, setAuditEvents] = usePersistentState('auditEvents', []);
  const toastTimer = useRef(null);
  const loggedOpen = useRef(false);

  const notify = (message) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4200);
  };

  const logAudit = (action, category, detail, object = 'TradingBible Capital', severity = 'info') => {
    setAuditEvents((current) => [
      {
        id: `ae-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: new Date().toISOString(),
        actor: user ? displayName(user) : 'Workspace operator',
        role: user ? 'Authenticated user' : 'Workspace',
        category,
        action,
        object,
        detail,
        severity,
      },
      ...current,
    ].slice(0, 250));
  };

  useEffect(() => {
    if (loggedOpen.current) return;
    loggedOpen.current = true;
    setAuditEvents((current) => [
      {
        id: `ae-open-${Date.now()}`,
        time: new Date().toISOString(),
        actor: user ? displayName(user) : 'Workspace operator',
        role: user ? 'Authenticated user' : 'Workspace',
        category: 'Workspace',
        action: 'Workspace opened',
        object: 'TradingBible Capital',
        detail: 'Pre-launch workspace opened. No fund vehicle, AUM, investor or live service exists.',
        severity: 'info',
      },
      ...current,
    ].slice(0, 250));
  }, [setAuditEvents, user]);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setDrawerOpen(false);
  }, [activeId]);

  useEffect(() => {
    if (section && !SECTION_BY_ID[section]) {
      navigate('/hedge-funds/portal/overview', { replace: true });
    }
  }, [navigate, section]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${active.label} · TradingBible Capital`;
    const existing = document.querySelector('meta[name="robots"]');
    const created = !existing;
    const meta = existing || document.createElement('meta');
    const previousRobots = existing?.content;
    if (created) {
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex,nofollow';
    return () => {
      document.title = previousTitle;
      if (created) meta.remove();
      else if (previousRobots != null) meta.content = previousRobots;
    };
  }, [active.label]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => { if (event.key === 'Escape') setDrawerOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const go = (id) => navigate(`/hedge-funds/portal/${id}`);
  const openModal = (type, payload = null) => setModal({ type, payload });
  const closeModal = () => setModal(null);

  const saveSettings = (next) => {
    setSettings({ ...next });
    logAudit('Settings saved', 'Settings', 'Browser-local fund configuration updated. No fund term or approval was created.', 'Fund settings');
  };

  const resetSettings = () => {
    setSettings({ ...DEFAULT_SETTINGS });
    logAudit('Settings reset', 'Settings', 'Reset to the pre-launch defaults.', 'Fund settings');
    notify('Workspace settings reset to the pre-launch defaults.');
  };

  const resetWorkspace = () => {
    setSettings({ ...DEFAULT_SETTINGS });
    setNotifications({ ...NOTIFICATION_DEFAULTS });
    setGates(clone(FUND_BUILD_GATES));
    setAuditEvents([
      {
        id: `ae-reset-${Date.now()}`,
        time: new Date().toISOString(),
        actor: user ? displayName(user) : 'Workspace operator',
        role: user ? 'Authenticated user' : 'Workspace',
        category: 'Workspace',
        action: 'Local workspace reset',
        object: 'TradingBible Capital',
        detail: 'All browser-local planning edits were cleared. No server or live record was changed.',
        severity: 'warning',
      },
    ]);
    closeModal();
    notify('Local planning edits cleared from this browser. No server or live record was changed.');
  };

  const toggleNotification = (key) => {
    setNotifications((current) => ({ ...current, [key]: !current[key] }));
  };

  const openCompliance = gates.filter((gate) => gate.workstream === 'regulatory' && !/complete|live|cleared/i.test(gate.status)).length;
  const avatar = user ? displayInitial(user) : 'TB';
  const avatarTitle = user ? displayName(user) : 'Workspace operator';
  const openBuild = gates.filter((gate) => gate.status === 'Decision needed').length;

  const saveGate = (values) => {
    const critical = values.critical === 'Yes';
    const existing = modal?.payload?.id ? gates.find((gate) => gate.id === modal.payload.id) : null;
    if (existing) {
      setGates((current) => current.map((gate) => (
        gate.id === existing.id ? { ...gate, ...values, critical } : gate
      )));
      logAudit(
        'Build item updated',
        'Fund build',
        `${values.item} · ${values.status} · evidence: ${values.evidence || 'none'}`,
        values.item,
        critical && values.status === 'Blocked' ? 'warning' : 'info',
      );
      notify('Build item updated. No evidence, approval or legal status was created.');
    } else {
      setGates((current) => [
        { id: `bg-${Date.now()}`, ...values, critical },
        ...current,
      ]);
      logAudit('Build item added', 'Fund build', `${values.item} · ${values.status}`, values.item);
      notify('Build item added to the planning register. Nothing was approved.');
    }
    closeModal();
  };

  const renderSection = () => {
    const prelaunch = PRELAUNCH_CONTENT[activeId];
    if (prelaunch) {
      return <PreLaunchSection {...prelaunch} onNavigate={go} />;
    }

    switch (activeId) {
      case 'readiness':
        return (
          <ReadinessSection
            gates={gates}
            onEditGate={(gate) => openModal('gate', gate)}
            onNavigate={go}
            notify={notify}
          />
        );
      case 'audit':
        return (
          <AuditTrailSection
            events={auditEvents}
            onInspect={(event) => openModal('auditEvent', event)}
            notify={notify}
          />
        );
      case 'operations':
        return <OperationsSection notify={notify} />;
      case 'settings':
        return (
          <SettingsSection
            settings={settings}
            notifications={notifications}
            onSaveSettings={saveSettings}
            onToggleNotification={toggleNotification}
            onResetSettings={resetSettings}
            onResetWorkspace={resetWorkspace}
            notify={notify}
          />
        );
      default:
        return (
          <OverviewSection
            onNavigate={go}
            gates={gates}
            notify={notify}
          />
        );
    }
  };

  return (
    <div className="at-shell tb-fund-shell">
      <aside className="fp-rail" aria-label="Fund portal navigation">
        <div className="fp-rail-inner">
          <Link to="/hedge-funds/portal/overview" className="fp-brand">
            <span className="fp-brand-mark">
              <img src={TRADINGBIBLE_LOGO} alt="" />
            </span>
            <span className="min-w-0">
              <BrandName name="TradingBible" className="fp-brand-word block" />
              <span className="fp-brand-sub block">Capital · fund operations</span>
            </span>
          </Link>

          <div className="fp-fund-chip">
            <span className="fp-fund-chip-icon"><Building2 className="h-3.5 w-3.5" /></span>
            <span className="fp-fund-chip-copy">
              <strong>{FUND_PROFILE.legalName}</strong>
              <span>Pre-launch · no fund vehicle</span>
            </span>
          </div>

          <nav className="fp-nav">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="fp-nav-group">
                <div className="fp-nav-label">{group.label}</div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const badge = item.id === 'compliance'
                      ? openCompliance
                      : item.id === 'readiness'
                        ? openBuild
                        : 0;
                    return (
                      <Link
                        key={item.id}
                        to={`/hedge-funds/portal/${item.id}`}
                        className={`fp-nav-link ${activeId === item.id ? 'is-active' : ''}`}
                        aria-current={activeId === item.id ? 'page' : undefined}
                      >
                        <span className="fp-nav-icon"><Icon className="h-3.5 w-3.5" /></span>
                        <span className="fp-nav-link-label">{item.label}</span>
                        {badge > 0 && <span className="fp-nav-badge">{badge}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="fp-rail-foot">
            <Link to="/hedge-funds" className="fp-rail-foot-link">
              <ArrowLeft className="h-3.5 w-3.5" /> Hedge funds page
            </Link>
            <Link to="/" className="fp-rail-foot-link">
              <ChevronRight className="h-3.5 w-3.5" /> Public site
            </Link>
            <div className="fp-rail-status"><i /> Pre-launch · no fund vehicle</div>
          </div>
        </div>
      </aside>

      <div className="fp-main">
        <header className="fp-topbar">
          <div className="fp-topbar-inner">
            <button
              type="button"
              className="fp-icon-btn fp-mobile-only"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open fund navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="fp-topbar-copy">
              <div className="fp-topbar-crumb">
                <span>TradingBible Capital</span>
                <span>/</span>
                <b>{active.label}</b>
              </div>
              <div className="fp-topbar-title">{active.label} workspace</div>
            </div>
            <PortalSearch onNavigate={go} />
            <div className="fp-topbar-actions">
              <span className="hidden sm:flex"><ThemeSwitcher inline /></span>
              <Link to="/hedge-funds" className="fp-icon-btn" title="Back to hedge funds" aria-label="Back to hedge funds">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <button
                type="button"
                className="fp-icon-btn"
                title="Notifications"
                aria-label="Notifications"
                onClick={() => notify('Notification centre. No live alerts are configured.')}
              >
                <Bell className="h-4 w-4" />
              </button>
              <span className="fp-avatar" title={avatarTitle}>{avatar}</span>
            </div>
          </div>
        </header>

        <main className="fp-content">
          <div className="fp-prelaunch">
            <span className="fp-prelaunch-icon"><ShieldCheck className="h-4 w-4" /></span>
            <div className="fp-prelaunch-copy">
              <strong>Pre-launch workspace.</strong> TradingBible Capital is proposed and has no fund vehicle, outside capital, AUM, investors, portfolio, audited track record or investor offering. Every section shows either a verified fact or a real gap. No figures are illustrative.
            </div>
            <AtBadge tone="amber" className="hidden sm:inline-flex">Not live</AtBadge>
          </div>
          {renderSection()}
        </main>
      </div>

      {drawerOpen && (
        <>
          <button type="button" className="fp-drawer-backdrop" aria-label="Close fund navigation" onClick={() => setDrawerOpen(false)} />
          <aside className="fp-drawer" aria-label="Fund portal navigation">
            <div className="fp-drawer-head">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="fp-brand-mark"><img src={TRADINGBIBLE_LOGO} alt="" /></span>
                <span className="min-w-0">
                  <BrandName name="TradingBible" className="fp-brand-word block" />
                  <span className="fp-brand-sub block">Fund operations</span>
                </span>
              </span>
              <button type="button" className="fp-icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="fp-drawer-nav">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="fp-nav-group">
                  <div className="fp-nav-label">{group.label}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.id}
                          to={`/hedge-funds/portal/${item.id}`}
                          onClick={() => setDrawerOpen(false)}
                          className={`fp-nav-link ${activeId === item.id ? 'is-active' : ''}`}
                        >
                          <span className="fp-nav-icon"><Icon className="h-3.5 w-3.5" /></span>
                          <span className="fp-nav-link-label">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="fp-drawer-foot">
              <div className="fp-drawer-theme">
                <span>Appearance</span>
                <ThemeSwitcher inline />
              </div>
              <Link to="/hedge-funds" onClick={() => setDrawerOpen(false)} className="fp-rail-foot-link">
                <ArrowLeft className="h-3.5 w-3.5" /> Hedge funds page
              </Link>
              <div className="fp-rail-status"><i /> Pre-launch · no fund vehicle</div>
            </div>
          </aside>
        </>
      )}

      <nav className="fp-bottom-dock" aria-label="Fund portal quick navigation">
        {['overview', 'readiness', 'audit'].map((id) => {
          const item = SECTION_BY_ID[id];
          const Icon = item.icon;
          return (
            <Link key={id} to={`/hedge-funds/portal/${id}`} className={`fp-dock-item ${activeId === id ? 'is-active' : ''}`}>
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button type="button" className={`fp-dock-item ${drawerOpen ? 'is-active' : ''}`} onClick={() => setDrawerOpen(true)}>
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {modal?.type === 'gate' && (
        <FormModal
          key={`gate-${modal.payload?.id || 'new'}`}
          title={modal.payload ? 'Update build item' : 'Log a build item'}
          sub="Planning record only. No evidence, approval, licence, appointment or launch status is created."
          submitLabel={modal.payload ? 'Save update' : 'Add item'}
          onClose={closeModal}
          onSubmit={saveGate}
          wide
          fields={[
            { name: 'workstream', label: 'Workstream', type: 'select', options: FUND_WORKSTREAMS.map((workstream) => ({ value: workstream.id, label: workstream.label })) },
            { name: 'item', label: 'Work item', required: true, full: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Decision needed', 'In progress', 'Not started', 'Blocked'] },
            { name: 'owner', label: 'Owner', required: true },
            { name: 'critical', label: 'Critical path', type: 'select', options: ['Yes', 'No'] },
            { name: 'evidence', label: 'Evidence today', type: 'textarea', placeholder: 'What actually exists today?', full: true },
            { name: 'next', label: 'Next action', type: 'textarea', placeholder: 'What is the next verifiable step?', full: true },
            { name: 'target', label: 'Target', placeholder: 'Q1 2027' },
          ]}
          initial={modal.payload ? {
            ...modal.payload,
            critical: modal.payload.critical ? 'Yes' : 'No',
          } : {
            workstream: 'vehicle',
            item: '',
            status: 'Decision needed',
            owner: 'Board',
            critical: 'Yes',
            evidence: '',
            next: '',
            target: '',
          }}
        />
      )}

      {modal?.type === 'auditEvent' && (
        <ModalShell
          title="Audit event"
          sub="Browser-local event. It is not tamper-evident or regulator-ready."
          onClose={closeModal}
          wide
          footer={(
            <>
              <AtButton variant="quiet" onClick={closeModal}>Close</AtButton>
              <AtButton
                variant="outline"
                icon={Download}
                onClick={() => {
                  downloadJson(`tbc-audit-${modal.payload.id}.json`, modal.payload);
                  notify('Audit event exported.');
                }}
              >
                Export event
              </AtButton>
            </>
          )}
        >
          <div className="fp-audit-detail-grid">
            {[
              ['Event ID', modal.payload.id],
              ['Time', modal.payload.time],
              ['Actor', `${modal.payload.actor} · ${modal.payload.role}`],
              ['Category', modal.payload.category],
              ['Action', modal.payload.action],
              ['Object', modal.payload.object],
              ['Severity', modal.payload.severity],
              ['Detail', modal.payload.detail],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <pre className="fp-audit-json">{JSON.stringify(modal.payload, null, 2)}</pre>
        </ModalShell>
      )}

      <Toast message={toast} />
    </div>
  );
}
