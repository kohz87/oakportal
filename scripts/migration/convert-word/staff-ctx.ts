import type { Ctx } from "../../../src/lib/ctx/types";
import { ctxForMembership } from "../../../src/lib/auth/ctx-for-membership";
import { db } from "../../../src/lib/db/client";

// The named staff user (by id or sign-in email) as the one who makes the changes, so the audit trail names a person and only what that person may
// do is done. Refused for somebody who is not an active member of the workspace.
export async function staffCtx(workspaceId: string, user: string): Promise<Ctx> {
  const found = await db.user.findFirst({ where: { status: "ACTIVE", OR: [{ id: user }, { email: { equals: user, mode: "insensitive" } }] }, select: { id: true, name: true } });
  const ctx = found && (await ctxForMembership(found.id, workspaceId));
  if (!ctx) throw new Error("That user is not an active member of that workspace.");
  return { ...ctx, actorName: found.name };
}
