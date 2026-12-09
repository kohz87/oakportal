import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { assertMicrosoftMayEnter } from "@/server/auth/microsoft/assert-microsoft-may-enter";

export type SwitchWorkspaceInput = {
  userId: string;
  sessionId: string;
  targetWorkspaceId: string;
  /** The session was opened with Microsoft: it may only move into a workspace that has switched Microsoft sign-in on. */
  viaMicrosoft: boolean;
};

// Moves the session to another workspace the user belongs to (a Microsoft session only into one with Microsoft sign-in on). Returns the Ctx for the new workspace.
// The audit entry is written in the target workspace, since that is where the person now works.
export async function switchWorkspace(input: SwitchWorkspaceInput): Promise<Ctx> {
  const session = await db.session.findUnique({
    where: { id: input.sessionId },
    select: { userId: true, revokedAt: true, expiresAt: true },
  });
  if (!session || session.userId !== input.userId || session.revokedAt || session.expiresAt <= new Date()) {
    throw new PermissionError("Sign in again to switch workspace.");
  }
  if (input.viaMicrosoft) await assertMicrosoftMayEnter(input.targetWorkspaceId);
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
