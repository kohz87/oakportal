import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { db } from "@/lib/db/client";

// The user's oldest active membership in an ACTIVE workspace, as a Ctx. Used at sign-in and for system emails.
export async function firstActiveCtx(userId: string): Promise<Ctx | null> {
  const membership = await db.membership.findFirst({
    where: { userId, status: "ACTIVE", workspace: { status: "ACTIVE" } },
    orderBy: { createdAt: "asc" },
    select: { workspaceId: true },
  });
  if (!membership) return null;
  return ctxForMembership(userId, membership.workspaceId);
}
