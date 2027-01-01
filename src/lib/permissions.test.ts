import { describe, expect, it } from 'vitest';
import { assignableRoles, canManageMembers, needsMfa } from './permissions';

describe('permissions', () => {
  it('never offers a role above your own', () => {
    expect(assignableRoles('admin').map((r) => r.key)).not.toContain('owner');
  });
  it('limits member management to owners and admins', () => {
    expect(canManageMembers('sales_manager')).toBe(false);
    expect(canManageMembers('admin')).toBe(true);
  });
  it('requires MFA for owners, admins and strict organisations', () => {
    expect(needsMfa('owner', false)).toBe(true);
    expect(needsMfa('sales_employee', false)).toBe(false);
    expect(needsMfa('sales_employee', true)).toBe(true);
  });
  it('treats unknown roles as having nothing', () => {
    expect(assignableRoles('nobody')).toHaveLength(0);
  });
});
