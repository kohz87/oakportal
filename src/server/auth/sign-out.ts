import { writeAudit } from "@/lib/audit/write-audit";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { revokeSession } from "@/lib/auth/revoke-session";
import { verifySessionToken } from "@/lib/auth/session-token";
import { db } from "@/lib/db/client";

// The caller clears the cookie with clearSessionCookie().
export async function signOut(token: string | null | undefined, ip?: string): Promise<void> {
  if (!token) return;
  const sid = await verifySessionToken(token);
  if (!sid) return;
  const session = await db.session.findUnique({
    where: { id: sid },
    select: { userId: true, workspaceId: true, revokedAt: true },
  });
  const ctx = session && !session.revokedAt ? await ctxForMembership(session.userId, session.workspaceId) : null;
  await db.$transaction(async (tx) => {
    await revokeSession(sid, tx);
    if (session && ctx) {
      await writeAudit(tx, { ...ctx, ip }, {
        action: "SIGN_OUT",
        resource: "users",
        resourceId: session.userId,
        summary: "Signed out",
      });
    }
  });
}
