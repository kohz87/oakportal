import { db } from "@/lib/db/client";
import { ADMIN_ROLE_NAME } from "@/server/admin-identity/is-admin-role";

// True when the workspace has an ACTIVE member on its system Admin role. Only then do its Admins decide who joins, so an import never adds anyone.
export async function workspaceHasActiveAdmin(workspaceId: string): Promise<boolean> {
  const count = await db.membership.count({ where: { workspaceId, status: "ACTIVE", role: { name: ADMIN_ROLE_NAME, isSystem: true } } });
  return count > 0;
}
