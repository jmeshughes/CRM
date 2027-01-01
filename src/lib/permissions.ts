// Mirrors the database for display only. The database enforces every rule.
export const ROLES = [
  { key: 'owner', name: 'Owner', rank: 50 },
  { key: 'admin', name: 'Administrator', rank: 40 },
  { key: 'sales_manager', name: 'Sales manager', rank: 30 },
  { key: 'sales_employee', name: 'Sales employee', rank: 20 },
  { key: 'read_only', name: 'Read-only', rank: 10 },
] as const;

export const rankOf = (key: string) => ROLES.find((r) => r.key === key)?.rank ?? 0;
export const canManageMembers = (role: string) => rankOf(role) >= 40;
export const assignableRoles = (role: string) => ROLES.filter((r) => r.rank <= rankOf(role));
export const needsMfa = (role: string, orgRequires: boolean) => orgRequires || rankOf(role) >= 40;
