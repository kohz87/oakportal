import type { PrismaClient } from "../../src/generated/prisma/client";

export interface SeedCounts {
  workspaces: number;
  roles: number;
  rolePermissions: number;
  users: number;
  memberships: number;
  permissionsByWorkspace: Record<string, number>;
}

// Counts the rows the seed owns, plus permission rows per workspace.
export async function countSeededRows(db: PrismaClient): Promise<SeedCounts> {
  const [workspaces, roles, rolePermissions, users, memberships] = await Promise.all([
    db.workspace.count(),
    db.role.count(),
    db.rolePermission.count(),
    db.user.count(),
    db.membership.count(),
  ]);

  const permissionsByWorkspace: Record<string, number> = {};
  const seededWorkspaces = await db.workspace.findMany({
    where: { slug: { in: ["oaktree", "demo"] } },
    select: { slug: true, roles: { select: { _count: { select: { permissions: true } } } } },
  });
  for (const ws of seededWorkspaces) {
    permissionsByWorkspace[ws.slug] = ws.roles.reduce((sum, r) => sum + r._count.permissions, 0);
  }

  return { workspaces, roles, rolePermissions, users, memberships, permissionsByWorkspace };
}
