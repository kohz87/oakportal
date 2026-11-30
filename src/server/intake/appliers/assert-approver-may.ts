import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { PermissionResource } from "@/lib/permissions/resources";
import type { PermissionActionInput } from "@/lib/permissions/to-permission-action";

// An agent proposal for a high-risk change (billing, delete, users, settings, backup) is applied as the approving person, and
// intake:approve alone must not be enough: the approver also needs the permission the change itself needs. Checked up front, so
// the item stays in the inbox for someone who has it instead of failing halfway.
export async function assertApproverMay(
  ctx: Ctx,
  resource: PermissionResource,
  action: PermissionActionInput,
  what: string,
): Promise<void> {
  if (ctx.actor !== "person") throw new PermissionError("Only a signed-in person can approve this.");
  if (!(await hasPermission(ctx, resource, action))) {
    throw new PermissionError("Approving this needs " + what + ". It stays in the inbox for someone who has it.");
  }
}
