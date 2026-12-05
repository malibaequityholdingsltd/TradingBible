import { describe, expect, it } from 'vitest';
import { hasFundAccess, isStaffUser } from './entitlements';

describe('fund workspace access', () => {
  it('denies anonymous, ordinary members and plan-only users', () => {
    expect(hasFundAccess(null)).toBe(false);
    expect(hasFundAccess({ role: 'user', plan: 'professional' })).toBe(false);
    expect(hasFundAccess({ role: 'user', fundAccess: false })).toBe(false);
    expect(hasFundAccess({ role: 'user', fundAccess: 'requested' })).toBe(false);
  });

  it('allows admins and hired staff', () => {
    expect(hasFundAccess({ role: 'admin' })).toBe(true);
    expect(hasFundAccess({ role: 'user', user_settings: { staff: { hired: true } } })).toBe(true);
    expect(isStaffUser({ user_settings: { staff: { hired: true } } })).toBe(true);
  });

  it('allows only explicitly approved fund accounts', () => {
    expect(hasFundAccess({ role: 'user', fundAccess: true })).toBe(true);
    expect(hasFundAccess({ role: 'user', fundAccess: 'approved' })).toBe(true);
  });
});
