import { db } from "@/lib/db/client";
import { ADMIN_ROLE_NAME } from "@/server/admin-identity/is-admin-role";

// True when the person is an ACTIVE member of the workspace on its system Admin role (the right to import into an existing workspace).
export async function isActiveAdminOf(userId: string | null, workspaceId: string): Promise<boolean> {
  if (userId === null) return false;
  const count = await db.membership.count({ where: { userId, workspaceId, status: "ACTIVE", role: { name: ADMIN_ROLE_NAME, isSystem: true } } });
  return count > 0;
}
