import { roleDescription } from "@/lib/permissions/role-description";

// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
// The columns a role list needs, with its member and permission counts.
export const ROLE_SUMMARY_SELECT = {
  id: true,
  name: true,
  description: true,
  isSystem: true,
  _count: { select: { memberships: true, permissions: true } },
  permissions: { select: { resource: true } },
} as const;

export type RoleSummary = {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  memberCount: number;
  permissionCount: number;
  /** How many different resources the role has at least one permission on. */
  resourceCount: number;
};

type RoleSummaryRow = {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  _count: { memberships: number; permissions: number };
  permissions: { resource: string }[];
};

export function toRoleSummary(row: RoleSummaryRow): RoleSummary {
  return {
    id: row.id,
    name: row.name,
    description: roleDescription(row),
    isSystem: row.isSystem,
    memberCount: row._count.memberships,
    permissionCount: row._count.permissions,
    resourceCount: new Set(row.permissions.map((permission) => permission.resource)).size,
  };
}
