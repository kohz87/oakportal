import { PermissionAction } from "../../src/generated/prisma/client";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { PERMISSION_RESOURCES, type PermissionResource } from "../../src/lib/permissions/resources";
import { expandGrants } from "./expand-grants";
import type { Action, Grant } from "./grant-type";
import { syncPermissions } from "./sync-permissions";


const ALL_ACTIONS: readonly Action[] = [
  PermissionAction.READ,
  PermissionAction.CREATE,
  PermissionAction.UPDATE,
  PermissionAction.DELETE,
  PermissionAction.APPROVE,
];
const WORK_ACTIONS: readonly Action[] = [PermissionAction.READ, PermissionAction.CREATE, PermissionAction.UPDATE];
const READ_ONLY: readonly Action[] = [PermissionAction.READ];

// Manager gets everything except DELETE on these resources.
const MANAGER_NO_DELETE: readonly PermissionResource[] = ["users", "roles", "bin", "workspace"];

// Admin only: a backup download holds the whole workspace, and MCP tokens give an agent access to it.
const ADMIN_ONLY: readonly PermissionResource[] = ["backup", "mcp"];

// Manager can see the connectors (to know what is switched on) but not change them.
const MANAGER_READ_ONLY: readonly PermissionResource[] = ["connectors"];

// Work resources for Staff: READ + CREATE + UPDATE.
const STAFF_WORK_RESOURCES: readonly PermissionResource[] = [
  "companies",
  "contacts",
  "communication",
  "tasks",
  "deadlines",
  "services",
  "pipelines",
  "vault",
  "generation",
  "esigning",
  "forms",
  "intake",
];

const DOCUMENT_RESOURCES: readonly PermissionResource[] = [
  "vault",
  "generation",
  "esigning",
  "forms",
  "templates",
  "partials",
];

// Seeded role names, in the order the mockup's Roles page lists them.
export const ROLE_NAMES = [
  "Admin",
  "Manager",
  "Staff",
  "Auditor",
  "Data Entry Clerk",
  "Document Manager",
  "Report Viewer",
] as const;
export type RoleName = (typeof ROLE_NAMES)[number];

export interface RoleSeed {
  name: RoleName;
  description: string;
  isSystem: boolean;
  grants: readonly Grant[];
}

// Matches the mockup's Roles page (prototype-v14, DATA roles list).
export const ROLE_SEEDS: readonly RoleSeed[] = [
  {
    name: "Admin",
    description: "Full internal staff administration access",
    isSystem: true,
    grants: PERMISSION_RESOURCES.map((r): Grant => [r, ALL_ACTIONS]),
  },
  {
    name: "Manager",
    description: "Manage all companies and operational workflows in this workspace",
    isSystem: true,
    grants: PERMISSION_RESOURCES.filter((r) => !ADMIN_ONLY.includes(r)).map((r): Grant => [
      r,
      MANAGER_READ_ONLY.includes(r)
        ? READ_ONLY
        : MANAGER_NO_DELETE.includes(r)
          ? ALL_ACTIONS.filter((a) => a !== PermissionAction.DELETE)
          : ALL_ACTIONS,
    ]),
  },
  {
    name: "Staff",
    description: "Read and work on all companies in this workspace",
    isSystem: true,
    grants: [
      ...STAFF_WORK_RESOURCES.map((r): Grant => [r, WORK_ACTIONS]),
      // Money: Staff read billing, exchange rates and the chart of accounts (Manager creates and updates).
      ["billing", READ_ONLY],
      ["fx", READ_ONLY],
      ["coa", READ_ONLY],
      // The Generate wizard lists templates and partials, so Staff can read them (editing needs Document Manager).
      ["templates", READ_ONLY],
      ["partials", READ_ONLY],
      // Staff see the automations and their run history; drafting and enabling need Manager.
      ["automations", READ_ONLY],
    ],
  },
  {
    name: "Auditor",
    description: "Read-only access to audit logs, companies and documents",
    isSystem: false,
    // Everything but the Admin-only resources and the connectors (which hold secrets).
    grants: PERMISSION_RESOURCES.filter((r) => !ADMIN_ONLY.includes(r) && !MANAGER_READ_ONLY.includes(r)).map((r): Grant => [r, READ_ONLY]),
  },
  {
    name: "Data Entry Clerk",
    description: "Create and update companies and contacts, no delete or export",
    isSystem: false,
    grants: [
      ["companies", WORK_ACTIONS],
      ["contacts", WORK_ACTIONS],
    ],
  },
  {
    name: "Document Manager",
    description: "Manage documents, templates and generation",
    isSystem: false,
    grants: [
      ...DOCUMENT_RESOURCES.map((r): Grant => [r, ALL_ACTIONS]),
      // Pickers for the company and its contacts when filing, requesting and generating.
      ["companies", READ_ONLY],
      ["contacts", READ_ONLY],
    ],
  },
  {
    name: "Report Viewer",
    description: "Read-only access to reports and summaries",
    isSystem: false,
    grants: [
      ["companies", READ_ONLY],
      ["deadlines", READ_ONLY],
      ["billing", READ_ONLY],
      ["fx", READ_ONLY],
      ["coa", READ_ONLY],
      ["audit", READ_ONLY],
    ],
  },
];

// Upserts the seven roles in each workspace and makes their permission rows match the table.
// Returns role ids keyed by "workspaceSlug:RoleName".
export async function upsertRoles(
  db: PrismaClient,
  workspaceIds: ReadonlyMap<string, string>,
): Promise<Map<string, string>> {
  const roleIds = new Map<string, string>();
  for (const [slug, workspaceId] of workspaceIds) {
    for (const seed of ROLE_SEEDS) {
      const role = await db.role.upsert({
        where: { workspaceId_name: { workspaceId, name: seed.name } },
        create: { workspaceId, name: seed.name, description: seed.description, isSystem: seed.isSystem },
        update: { description: seed.description, isSystem: seed.isSystem },
      });
      roleIds.set(`${slug}:${seed.name}`, role.id);
      await syncPermissions(db, role.id, expandGrants(seed.grants));
    }
  }
  return roleIds;
}
