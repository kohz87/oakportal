import type { PrismaClient } from "../../../src/generated/prisma/client";
import { requireId } from "../../../prisma/seed-data/require-id";
import { upsertRoles } from "../../../prisma/seed-data/roles";

// The Admin role of a workspace. A new workspace gets the seven system roles with the seed's permissions. A workspace that
// already has roles keeps them as they are, so this never rewrites permissions the seed did not create.
export async function ensureAdminRole(db: PrismaClient, workspaceId: string, slug: string): Promise<string> {
  const existing = await db.role.findUnique({
    where: { workspaceId_name: { workspaceId, name: "Admin" } },
    select: { id: true },
  });
  if (existing) return existing.id;
  const roleCount = await db.role.count({ where: { workspaceId } });
  if (roleCount > 0) {
    throw new Error("The workspace has roles but no Admin role. Add an Admin role in the portal, then run the setup again.");
  }
  const roleIds = await upsertRoles(db, new Map([[slug, workspaceId]]));
  return requireId(roleIds, slug + ":Admin", "role");
}
