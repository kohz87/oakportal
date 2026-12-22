import type { Ctx } from "@/lib/ctx/types";
import { loadActiveMemberRoleId } from "@/lib/workspace/load-active-member-role-id";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { StepPermission } from "../actions/action-permissions";
import { OwnerCannotRunError } from "./owner-cannot-run-error";

// Refuses a step when its owner is no longer an active member, or no longer holds a permission the step needs. An automation can never do more than
// the member who turned it on could do. The membership lookup is in lib/workspace (identity table, raw client).
export async function assertOwnerMayRun(workspaceId: string, ownerUserId: string | null, permissions: readonly StepPermission[]): Promise<void> {
  if (!ownerUserId) throw new OwnerCannotRunError("No member is set to run this automation. Turn it on again to choose one.");
  const roleId = await loadActiveMemberRoleId(workspaceId, ownerUserId);
  if (!roleId) throw new OwnerCannotRunError("The member who turned this on is no longer in this workspace.");
  const ownerCtx: Ctx = { userId: ownerUserId, workspaceId, roleId, actor: "person", channel: "portal" };
  for (const permission of permissions) {
    if (!(await hasPermission(ownerCtx, permission.resource, permission.action))) {
      throw new OwnerCannotRunError("The member who turned this on no longer has permission to " + permission.action + " " + permission.resource + ".");
    }
  }
}
