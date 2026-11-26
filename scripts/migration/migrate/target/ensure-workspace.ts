import type { PrismaClient } from "@/generated/prisma/client";
import { upsertRoles } from "../../../../prisma/seed-data/roles";

export interface TargetWorkspace {
  id: string;
  created: boolean;
}

// The target workspace by slug. Its id is the Oakcloud tenant id (D-02), so foreign keys carry over unchanged.
// It is created with the standard roles when missing. A dry run never writes; a missing workspace gets a placeholder id.
export async function ensureWorkspace(
  db: PrismaClient,
  slug: string,
  name: string,
  tenantId: string,
  dryRun: boolean,
): Promise<TargetWorkspace> {
  const found = await db.workspace.findUnique({ where: { slug }, select: { id: true } });
  if (found) {
    if (found.id !== tenantId) throw new Error("The workspace slug already exists with a different id than the Oakcloud tenant");
    return { id: found.id, created: false };
  }
  if (dryRun) return { id: tenantId, created: false };
  const created = await db.workspace.create({ data: { id: tenantId, slug, name, status: "ACTIVE" }, select: { id: true } });
  await upsertRoles(db, new Map([[slug, created.id]]));
  return { id: created.id, created: true };
}
