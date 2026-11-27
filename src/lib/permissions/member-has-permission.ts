import type { PermissionResource } from "./resources";
import { db } from "@/lib/db/client";
import { roleHasPermission } from "./role-has-permission";
import type { PermissionActionInput } from "./to-permission-action";

// Whether an active member of this workspace holds one permission through their role. False for someone who is not an
// active member (left, suspended or deactivated).
export async function memberHasPermission(
  workspaceId: string,
  userId: string,
  resource: PermissionResource,
  action: PermissionActionInput,
): Promise<boolean> {
  const membership = await db.membership.findFirst({
    where: { workspaceId, userId, status: "ACTIVE", user: { status: "ACTIVE" } },
    select: { roleId: true },
  });
  return membership ? roleHasPermission(workspaceId, membership.roleId, resource, action) : false;
}
