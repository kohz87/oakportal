import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isWorkspaceMember } from "@/lib/workspace/is-workspace-member";

// Refuses an owner id that is not an active member of the caller's workspace. Null or undefined (no owner) passes.
export async function assertOwnerIsMember(ctx: Ctx, ownerUserId: string | null | undefined): Promise<void> {
  if (!ownerUserId) return;
  if (await isWorkspaceMember(ctx, ownerUserId)) return;
  throw new ValidationError("Choose an owner from the list.", { ownerUserId: ["Choose an owner from the list."] });
}
