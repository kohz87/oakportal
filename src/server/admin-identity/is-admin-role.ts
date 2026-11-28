// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
// The seeded Admin role. Only the system role counts, so a custom role named Admin does not.
export const ADMIN_ROLE_NAME = "Admin";

export function isAdminRole(role: { name: string; isSystem: boolean }): boolean {
  return role.isSystem && role.name === ADMIN_ROLE_NAME;
}
