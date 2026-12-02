import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Bell, Building2, ChevronRight, Menu, ShieldCheck, X,
} from 'lucide-react';
import { AtBadge } from '@/components/AtelierUI';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import { BrandName, TRADINGBIBLE_LOGO } from '@/components/BrandLogo';
import { useAuth } from '@/hooks/useAuth';
import { displayInitial, displayName } from '@/lib/displayName';
import {
  CAPITAL_CALLS, COMPLIANCE_ITEMS, DOCUMENTS, FUND_PROFILE, INVESTORS,
  POSITIONS, PRECLEARANCE, REPORTS, RESEARCH_NOTES, TEAM,
} from '@/lib/fundPortalData';
import {
  DEFAULT_SETTINGS, FormModal, InvestorDetailModal, NAV_GROUPS, NOTIFICATION_DEFAULTS,
  PortalSearch, SECTION_BY_ID, Toast,
} from '@/components/fund-portal/FundPortalUI';
import {
  CapitalSection, ComplianceSection, DocumentsSection, InvestorsSection,
  OperationsSection, OverviewSection, PortfolioSection, ReportsSection,
  ResearchSection, RiskSection, SettingsSection, TeamSection,
} from '@/components/fund-portal/FundPortalSections';
import '@/styles/fund-portal.css';

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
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
  const [investors, setInvestors] = useState(INVESTORS);
  const [positions, setPositions] = useState(POSITIONS);
  const [capitalCalls, setCapitalCalls] = useState(CAPITAL_CALLS);
  const [notes, setNotes] = useState(RESEARCH_NOTES);
  const [documents, setDocuments] = useState(DOCUMENTS);
  const [reports, setReports] = useState(REPORTS);
  const [team, setTeam] = useState(TEAM);
  const [compliance, setCompliance] = useState(COMPLIANCE_ITEMS);
  const [preclearance, setPreclearance] = useState(PRECLEARANCE);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [notifications, setNotifications] = useState(NOTIFICATION_DEFAULTS);
  const [stressRun, setStressRun] = useState('30 Nov 2026 · 17:00');
  const toastTimer = useRef(null);

  const notify = (message) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 4200);
  };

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

  const runStress = () => {
    setStressRun(new Date().toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }));
    notify('Demo stress test re-run. No live market data or risk engine was called.');
  };

  const updateCompliance = (id) => {
    setCompliance((current) => current.map((item) => (
      item.id === id ? { ...item, status: 'Complete' } : item
    )));
    notify('Demo compliance item marked complete.');
  };

  const updatePreclearance = (id, status) => {
    setPreclearance((current) => current.map((item) => (
      item.id === id ? { ...item, status } : item
    )));
    notify(`Demo pre-clearance request ${status.toLowerCase()}.`);
  };

  const saveSettings = (next) => setSettings({ ...next });

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    notify('Demo settings reset to the default configuration.');
  };

  const toggleNotification = (key) => {
    setNotifications((current) => ({ ...current, [key]: !current[key] }));
  };

  const openCompliance = compliance.filter((item) => !/complete/i.test(item.status)).length;
  const openKyc = investors.filter((investor) => investor.kyc !== 'Approved').length;
  const avatar = user ? displayInitial(user) : 'MC';
  const avatarTitle = user ? displayName(user) : 'Demo operator';

  const addInvestor = (values) => {
    const commitment = number(values.commitment);
    setInvestors((current) => [
      {
        id: `i-${Date.now()}`,
        name: values.name,
        type: values.type,
        jurisdiction: values.jurisdiction,
        commitment,
        funded: 0,
        unfunded: commitment,
        kyc: values.kyc,
        status: 'Onboarding',
        owner: values.owner,
        since: 'Dec 2026',
        email: values.email,
      },
      ...current,
    ]);
    closeModal();
    notify('Demo investor added to the register. No live record was created.');
  };

  const addPosition = (values) => {
    const quantity = number(values.quantity);
    const entry = number(values.entry);
    const last = number(values.last);
    const direction = values.side === 'Short' ? -1 : 1;
    setPositions((current) => [
      ...current,
      {
        id: `p-${Date.now()}`,
        symbol: values.symbol.toUpperCase(),
        name: values.name,
        assetClass: values.assetClass,
        side: values.side,
        quantity,
        entry,
        last,
        pnl: Math.round((last - entry) * quantity * direction),
        weight: number(values.weight),
        liquidity: number(values.liquidity),
        region: values.region,
      },
    ]);
    closeModal();
    notify('Demo position added to the book. No order was routed.');
  };

  const addCapitalCall = (values) => {
    setCapitalCalls((current) => [
      ...current,
      {
        id: `cc-${Date.now()}`,
        ref: `Call ${String(current.length + 1).padStart(3, '0')}`,
        date: 'Today',
        purpose: values.purpose,
        amount: number(values.amount),
        due: values.due,
        funded: 0,
        status: values.status,
      },
    ]);
    closeModal();
    notify('Demo capital call created. No investor notice was sent.');
  };

  const addNote = (values) => {
    setNotes((current) => [
      {
        id: `r-${Date.now()}`,
        title: values.title,
        author: values.author,
        date: 'Today',
        tags: String(values.tags || 'Macro').split(',').map((tag) => tag.trim()).filter(Boolean),
        conviction: values.conviction,
        status: values.status,
        linked: values.linked,
        summary: values.summary,
      },
      ...current,
    ]);
    closeModal();
    notify('Demo research note added. No external file was attached.');
  };

  const addDocument = (values) => {
    setDocuments((current) => [
      {
        id: `doc-${Date.now()}`,
        name: values.name,
        category: values.category,
        status: values.status,
        version: 'v0.1',
        owner: values.owner,
        updated: 'Today',
        access: values.access,
      },
      ...current,
    ]);
    closeModal();
    notify('Demo document row added. No file was uploaded.');
  };

  const addReport = (values) => {
    setReports((current) => [
      {
        id: `rep-${Date.now()}`,
        name: values.name,
        period: values.period,
        type: values.type,
        status: 'Draft',
        owner: values.owner,
        note: values.note || '',
        updated: 'Today',
      },
      ...current,
    ]);
    closeModal();
    notify('Demo report draft created. No PDF was generated.');
  };

  const addTeamMember = (values) => {
    setTeam((current) => [
      ...current,
      {
        id: `tm-${Date.now()}`,
        name: values.name,
        role: values.role,
        email: values.email,
        access: values.access,
        status: 'Demo seat',
      },
    ]);
    closeModal();
    notify('Demo seat added. No invitation was sent.');
  };

  const renderSection = () => {
    switch (activeId) {
      case 'portfolio':
        return <PortfolioSection positions={positions} onOpenModal={openModal} notify={notify} />;
      case 'risk':
        return <RiskSection onRunStress={runStress} stressRun={stressRun} notify={notify} />;
      case 'investors':
        return (
          <InvestorsSection
            investors={investors}
            onOpenModal={openModal}
            onSelectInvestor={(investor) => setModal({ type: 'investorDetail', payload: investor })}
            notify={notify}
          />
        );
      case 'capital':
        return <CapitalSection capitalCalls={capitalCalls} onOpenModal={openModal} notify={notify} />;
      case 'research':
        return <ResearchSection notes={notes} onOpenModal={openModal} notify={notify} />;
      case 'compliance':
        return (
          <ComplianceSection
            compliance={compliance}
            preclearance={preclearance}
            onUpdateCompliance={updateCompliance}
            onUpdatePreclearance={updatePreclearance}
            notify={notify}
          />
        );
      case 'documents':
        return <DocumentsSection documents={documents} onOpenModal={openModal} notify={notify} />;
      case 'reports':
        return <ReportsSection reports={reports} onOpenModal={openModal} onCreateReport={addReport} notify={notify} />;
      case 'operations':
        return <OperationsSection notify={notify} />;
      case 'team':
        return <TeamSection team={team} onOpenModal={openModal} notify={notify} />;
      case 'settings':
        return (
          <SettingsSection
            settings={settings}
            notifications={notifications}
            onSaveSettings={saveSettings}
            onToggleNotification={toggleNotification}
            onResetSettings={resetSettings}
            notify={notify}
          />
        );
      default:
        return (
          <OverviewSection
            onNavigate={go}
            onOpenModal={openModal}
            onRunStress={runStress}
            stressRun={stressRun}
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
              <span>Demo workspace · proposed</span>
            </span>
          </div>

          <nav className="fp-nav">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="fp-nav-group">
                <div className="fp-nav-label">{group.label}</div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const badge = item.id === 'compliance' ? openCompliance : item.id === 'investors' ? openKyc : 0;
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
            <div className="fp-rail-status"><i /> Demo workspace · not a live fund</div>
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
                onClick={() => notify('Demo notification centre. No live alerts are configured.')}
              >
                <Bell className="h-4 w-4" />
              </button>
              <span className="fp-avatar" title={avatarTitle}>{avatar}</span>
            </div>
          </div>
        </header>

        <main className="fp-content">
          <div className="fp-demo">
            <span className="fp-demo-icon"><ShieldCheck className="h-4 w-4" /></span>
            <div className="fp-demo-copy">
              <strong>Demo workspace.</strong> TradingBible Capital is proposed and has no fund vehicle, outside capital, AUM, audited track record or investor offering. Every figure, investor and document below is illustrative.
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
              <div className="fp-rail-status"><i /> Demo workspace · not a live fund</div>
            </div>
          </aside>
        </>
      )}

      <nav className="fp-bottom-dock" aria-label="Fund portal quick navigation">
        {['overview', 'portfolio', 'investors'].map((id) => {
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

      {modal?.type === 'investor' && (
        <FormModal
          key="investor"
          title="Add an investor"
          sub="Demo record only. No live investor, KYC check or capital commitment is created."
          submitLabel="Add investor"
          onClose={closeModal}
          onSubmit={addInvestor}
          fields={[
            { name: 'name', label: 'Investor name', required: true, full: true },
            { name: 'type', label: 'Investor type', type: 'select', options: ['Family office', 'Endowment', 'Pension', 'Fund of funds', 'Insurance', 'Private wealth'], required: true },
            { name: 'jurisdiction', label: 'Jurisdiction', required: true },
            { name: 'commitment', label: 'Commitment ($M)', type: 'number', step: '0.1', required: true },
            { name: 'kyc', label: 'KYC status', type: 'select', options: ['In review', 'Approved', 'Expired'] },
            { name: 'owner', label: 'Relationship owner', type: 'select', options: ['Maya Chen', 'Elena Rossi', 'Daniel Ruiz'] },
            { name: 'email', label: 'Email', type: 'email', required: true, full: true },
          ]}
          initial={{ name: '', type: 'Family office', jurisdiction: 'United States', commitment: 10, kyc: 'In review', owner: 'Maya Chen', email: '' }}
        />
      )}

      {modal?.type === 'position' && (
        <FormModal
          key="position"
          title="Add a position"
          sub="Demo position only. No order is routed and no broker is connected."
          submitLabel="Add position"
          onClose={closeModal}
          onSubmit={addPosition}
          wide
          fields={[
            { name: 'symbol', label: 'Symbol', required: true },
            { name: 'name', label: 'Instrument name', required: true },
            { name: 'assetClass', label: 'Asset class', type: 'select', options: ['Equity index', 'Rates', 'FX', 'Commodities', 'Single-name equity', 'Cash'] },
            { name: 'side', label: 'Side', type: 'select', options: ['Long', 'Short'] },
            { name: 'quantity', label: 'Quantity', type: 'number', step: '1', required: true },
            { name: 'entry', label: 'Entry price', type: 'number', step: '0.0001', required: true },
            { name: 'last', label: 'Last price', type: 'number', step: '0.0001', required: true },
            { name: 'weight', label: 'NAV weight (%)', type: 'number', step: '0.1', required: true },
            { name: 'liquidity', label: 'Liquidity (days)', type: 'number', step: '1' },
            { name: 'region', label: 'Region', type: 'select', options: ['United States', 'Europe', 'Japan', 'Global'] },
          ]}
          initial={{ symbol: '', name: '', assetClass: 'Equity index', side: 'Long', quantity: 1, entry: 100, last: 100, weight: 1, liquidity: 1, region: 'United States' }}
        />
      )}

      {modal?.type === 'capitalCall' && (
        <FormModal
          key="capitalCall"
          title="Create a capital call"
          sub="Demo call only. No investor notice is sent and no cash is moved."
          submitLabel="Create call"
          onClose={closeModal}
          onSubmit={addCapitalCall}
          fields={[
            { name: 'purpose', label: 'Purpose', required: true, full: true },
            { name: 'amount', label: 'Amount ($M)', type: 'number', step: '0.1', required: true },
            { name: 'due', label: 'Due date', placeholder: '31 Jan 2027', required: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Open', 'Funded'] },
          ]}
          initial={{ purpose: '', amount: 5, due: '', status: 'Scheduled' }}
        />
      )}

      {modal?.type === 'research' && (
        <FormModal
          key="research"
          title="Add a research note"
          sub="Demo note only. No external research file or market-data feed is attached."
          submitLabel="Add note"
          onClose={closeModal}
          onSubmit={addNote}
          wide
          fields={[
            { name: 'title', label: 'Title', required: true, full: true },
            { name: 'author', label: 'Author', type: 'select', options: ['Marcus Bell', 'Daniel Ruiz', 'Priya Nair'] },
            { name: 'conviction', label: 'Conviction', type: 'select', options: ['High', 'Medium', 'Low'] },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'In review', 'Published'] },
            { name: 'linked', label: 'Linked position', placeholder: 'ES', required: true },
            { name: 'tags', label: 'Tags', placeholder: 'Macro, FX', full: true },
            { name: 'summary', label: 'Summary', type: 'textarea', required: true, full: true },
          ]}
          initial={{ title: '', author: 'Marcus Bell', conviction: 'Medium', status: 'Draft', linked: '', tags: 'Macro', summary: '' }}
        />
      )}

      {modal?.type === 'document' && (
        <FormModal
          key="document"
          title="Add a document"
          sub="Demo row only. No file is uploaded or stored."
          submitLabel="Add document"
          onClose={closeModal}
          onSubmit={addDocument}
          fields={[
            { name: 'name', label: 'Document name', required: true, full: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Offering', 'Fund formation', 'Investor relations', 'Compliance', 'Operations', 'Reporting'] },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'In review', 'Final'] },
            { name: 'owner', label: 'Owner', required: true },
            { name: 'access', label: 'Access', type: 'select', options: ['Founders', 'Investors', 'All staff'] },
          ]}
          initial={{ name: '', category: 'Offering', status: 'Draft', owner: 'Maya Chen', access: 'Founders' }}
        />
      )}

      {modal?.type === 'report' && (
        <FormModal
          key="report"
          title="Generate a report draft"
          sub="Demo draft only. No PDF, filing or investor communication is produced."
          submitLabel="Create draft"
          onClose={closeModal}
          onSubmit={addReport}
          fields={[
            { name: 'name', label: 'Report name', required: true, full: true },
            { name: 'period', label: 'Period', type: 'select', options: ['Nov 2026', 'Q4 2026', 'FY 2026'] },
            { name: 'type', label: 'Type', type: 'select', options: ['Investor', 'Operations', 'Risk', 'Regulatory', 'Compliance'] },
            { name: 'owner', label: 'Owner', type: 'select', options: ['Elena Rossi', 'Maya Chen', 'Priya Nair', 'Sam Okafor'] },
          ]}
          initial={{ name: 'Monthly investor letter', period: 'Nov 2026', type: 'Investor', owner: 'Elena Rossi' }}
        />
      )}

      {modal?.type === 'team' && (
        <FormModal
          key="team"
          title="Invite a team member"
          sub="Demo seat only. No invitation email is sent and no account is created."
          submitLabel="Add demo seat"
          onClose={closeModal}
          onSubmit={addTeamMember}
          fields={[
            { name: 'name', label: 'Full name', required: true, full: true },
            { name: 'role', label: 'Role', required: true },
            { name: 'email', label: 'Email', type: 'email', required: true },
            { name: 'access', label: 'Access', type: 'select', options: ['Admin', 'Portfolio', 'Risk', 'Research', 'Investors', 'Compliance'] },
          ]}
          initial={{ name: '', role: '', email: '', access: 'Portfolio' }}
        />
      )}

      {modal?.type === 'investorDetail' && (
        <InvestorDetailModal
          investor={modal.payload}
          onClose={closeModal}
          onNavigate={(id) => { closeModal(); go(id); }}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
