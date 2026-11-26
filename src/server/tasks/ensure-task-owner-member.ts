import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isWorkspaceMember } from "@/lib/workspace/is-workspace-member";

// A task owner must be an active member of this workspace. Null and undefined mean no owner and pass.
export async function ensureTaskOwnerMember(ctx: Ctx, ownerId: string | null | undefined): Promise<void> {
  if (!ownerId) return;
  if (!(await isWorkspaceMember(ctx, ownerId))) {
    throw new ValidationError("Owner must be a member of this workspace.", { ownerId: ["Not a workspace member."] });
  }
}
