import type { PermissionAction, PrismaClient } from "../../src/generated/prisma/client";

// Adds missing permission rows and removes stale ones, so the row set equals the table.
export async function syncPermissions(db: PrismaClient, roleId: string, desired: string[]): Promise<void> {
  const existing = await db.rolePermission.findMany({ where: { roleId } });
  const desiredSet = new Set(desired);
  const existingKeys = new Set(existing.map((p) => `${p.resource}|${p.action}`));

  const staleIds = existing
    .filter((p) => !desiredSet.has(`${p.resource}|${p.action}`))
    .map((p) => p.id);
  if (staleIds.length > 0) {
    await db.rolePermission.deleteMany({ where: { id: { in: staleIds } } });
  }

  const missing = desired
    .filter((key) => !existingKeys.has(key))
    .map((key) => {
      const [resource, action] = key.split("|");
      return { roleId, resource, action: action as PermissionAction };
    });
  if (missing.length > 0) {
    await db.rolePermission.createMany({ data: missing, skipDuplicates: true });
  }
}
