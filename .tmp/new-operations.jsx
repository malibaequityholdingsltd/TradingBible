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

