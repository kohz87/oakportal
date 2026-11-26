import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";

export type SwitchWorkspaceInput = {
  userId: string;
  sessionId: string;
  targetWorkspaceId: string;
};

// Moves the session to another workspace the user belongs to. Returns the Ctx for the new workspace.
// The audit entry is written in the target workspace, since that is where the person now works.
export async function switchWorkspace(input: SwitchWorkspaceInput): Promise<Ctx> {
  const session = await db.session.findUnique({
    where: { id: input.sessionId },
    select: { userId: true, revokedAt: true, expiresAt: true },
  });
  if (!session || session.userId !== input.userId || session.revokedAt || session.expiresAt <= new Date()) {
    throw new PermissionError("Sign in again to switch workspace.");
  }
  const ctx = await ctxForMembership(input.userId, input.targetWorkspaceId);
  if (!ctx) throw new PermissionError("You are not a member of that workspace.");
  await db.$transaction(async (tx) => {
    await tx.session.update({
      where: { id: input.sessionId },
      data: { workspaceId: input.targetWorkspaceId },
    });
    await writeAudit(tx, ctx, {
      action: "SWITCH_WORKSPACE",
      resource: "workspace",
      resourceId: input.targetWorkspaceId,
      summary: "Switched to this workspace",
    });
  });
  return ctx;
}
