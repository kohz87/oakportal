import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

// Builds a portal Ctx when the user has an ACTIVE membership in an ACTIVE workspace. A suspended membership gets nothing.
export async function ctxForMembership(userId: string, workspaceId: string): Promise<Ctx | null> {
  const membership = await db.membership.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { roleId: true, status: true, workspace: { select: { status: true } } },
  });
  if (!membership || membership.status !== "ACTIVE" || membership.workspace.status !== "ACTIVE") return null;
  return { userId, workspaceId, roleId: membership.roleId, actor: "person", channel: "portal" };
}
