// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { db } from "@/lib/db/client";
import { grantKey } from "./grant-keys";

// The grants a role of this workspace holds, as "resource:ACTION" keys.
export async function loadRoleGrantKeys(workspaceId: string, roleId: string): Promise<Set<string>> {
  const rows = await db.rolePermission.findMany({
    where: { roleId, role: { workspaceId } },
    select: { resource: true, action: true },
  });
  return new Set(rows.map((row) => grantKey(row.resource, row.action)));
}
