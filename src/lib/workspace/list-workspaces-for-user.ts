import { db } from "@/lib/db/client";

export type WorkspaceOption = {
  workspaceId: string;
  name: string;
  slug: string;
  roleId: string;
  roleName: string;
};

export async function listWorkspacesForUser(userId: string): Promise<WorkspaceOption[]> {
  const rows = await db.membership.findMany({
    where: { userId, status: "ACTIVE", workspace: { status: "ACTIVE" } },
    orderBy: { createdAt: "asc" },
    select: {
      roleId: true,
      role: { select: { name: true } },
      workspace: { select: { id: true, name: true, slug: true } },
    },
  });
  return rows.map((row) => ({
    workspaceId: row.workspace.id,
    name: row.workspace.name,
    slug: row.workspace.slug,
    roleId: row.roleId,
    roleName: row.role.name,
  }));
}
