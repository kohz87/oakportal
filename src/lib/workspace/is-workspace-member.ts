import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

// True when userId is an active person with a membership in the caller's workspace. User and Membership are
// identity tables, so this uses the raw client and reads no personal fields.
export async function isWorkspaceMember(ctx: Ctx, userId: string): Promise<boolean> {
  const row = await db.membership.findFirst({
    where: { workspaceId: ctx.workspaceId, userId, status: "ACTIVE", user: { status: "ACTIVE" } },
    select: { userId: true },
  });
  return row !== null;
}
