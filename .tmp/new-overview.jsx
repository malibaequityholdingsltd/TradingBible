/* ── Pre-launch empty states ───────────────────────────────────────── */

const NO_FUND_FACTS = [
  ['Fund vehicle', 'None formed'],
  ['AUM', 'Not applicable'],
  ['Outside capital', 'None'],
  ['Investors', 'None'],
  ['Track record', 'None'],
  ['Service providers', 'None appointed'],
];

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

