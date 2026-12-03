import { describe, expect, it } from 'vitest';
import {
  AUDIT_EVENTS, FUND_BUILD_GATES, FUND_PROFILE, FUND_WORKSTREAMS, INVESTORS, LIVE_GATES, LP_REQUESTS,
} from './fundPortalData';

const GATE_STATUSES = new Set(['Decision needed', 'In progress', 'Not started', 'Blocked']);

describe('fund portal data integrity', () => {
  it('keeps the fund-build register internally consistent', () => {
    expect(FUND_WORKSTREAMS).toHaveLength(9);
    expect(LIVE_GATES).toHaveLength(9);
    expect(FUND_BUILD_GATES.length).toBeGreaterThanOrEqual(50);

    const workstreamIds = new Set(FUND_WORKSTREAMS.map((workstream) => workstream.id));
    const gateIds = FUND_BUILD_GATES.map((gate) => gate.id);
    expect(new Set(gateIds).size).toBe(gateIds.length);

    for (const gate of FUND_BUILD_GATES) {
      expect(workstreamIds.has(gate.workstream)).toBe(true);
      expect(GATE_STATUSES.has(gate.status)).toBe(true);
      expect(gate.item.length).toBeGreaterThan(0);
      expect(gate.evidence.length).toBeGreaterThan(0);
      expect(gate.evidence.toLowerCase()).not.toContain('demo');
    }
  });

  it('does not seed any live fund gate or fake fund record', () => {
    expect(FUND_BUILD_GATES.filter((gate) => /complete|live|cleared/i.test(gate.status))).toHaveLength(0);
    expect(INVESTORS).toHaveLength(0);
    expect(LP_REQUESTS).toHaveLength(0);
    expect(AUDIT_EVENTS).toHaveLength(0);
  });

  it('keeps the fund profile explicitly pre-launch', () => {
    expect(FUND_PROFILE.status).toMatch(/pre-launch/i);
    expect(FUND_PROFILE.vehicle).toMatch(/no fund vehicle/i);
    expect(FUND_PROFILE.fundEntity).toMatch(/none/i);
    expect(FUND_PROFILE.inception).toMatch(/not launched/i);
    expect(FUND_PROFILE.aum).toMatch(/not applicable/i);
    expect(FUND_PROFILE.administrator).toMatch(/not appointed/i);
    expect(FUND_PROFILE.auditor).toMatch(/not appointed/i);
    expect(FUND_PROFILE.primeBroker).toMatch(/not appointed/i);
  });

  it('records only verified manager facts', () => {
    expect(FUND_PROFILE.managerEntity).toContain('TradingBible Holdings');
    expect(FUND_PROFILE.managerFileNumber).toBe('10821679');
    expect(FUND_PROFILE.managerFormed).toMatch(/28 October 2026/);
    expect(FUND_PROFILE.managerGoodStanding).toMatch(/3 November 2026/);
  });
});
