import type { PermissionResource } from "./resources";
import { db } from "@/lib/db/client";
import { toPermissionAction, type PermissionActionInput } from "./to-permission-action";

// Whether a role of this workspace holds one permission. Used to check, before something is published, that the person or
// role it names could actually act. The role must belong to the workspace, so a role id from another workspace grants nothing.
export async function roleHasPermission(
  workspaceId: string,
  roleId: string,
  resource: PermissionResource,
  action: PermissionActionInput,
): Promise<boolean> {
  const row = await db.rolePermission.findFirst({
    where: { roleId, resource, action: toPermissionAction(action), role: { workspaceId } },
    select: { roleId: true },
  });
  return row !== null;
}
