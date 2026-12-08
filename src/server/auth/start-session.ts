import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { createSession } from "@/lib/auth/create-session";
import type { Ctx } from "@/lib/ctx/types";

export type StartSessionInput = {
  user: { id: string; name: string };
  ctx: Ctx;
  /** The rate-limit key the account's attempts were counted under (signInKey for a password, microsoftSignInKey for Microsoft). */
  attemptsKey: string;
  /** The global rate-limit slot taken for this attempt; a sign-in that worked gives it back. */
  globalSlot: string;
  ip?: string;
  userAgent?: string;
  remember: boolean;
  method: "password" | "microsoft";
};

// What every successful sign-in does, inside the caller's transaction: forgets the account's attempts, gives the global slot
// back, sets lastLoginAt, creates the session and writes the SIGN_IN audit entry. Returns the signed session token.
// A password sign-in keeps its old audit text; a Microsoft one says so in the summary and in "after".
export async function startSession(tx: Prisma.TransactionClient, input: StartSessionInput): Promise<string> {
  const { user, ctx, ip } = input;
  await tx.authAttempt.deleteMany({ where: { key: input.attemptsKey } });
  await tx.authAttempt.deleteMany({ where: { id: input.globalSlot } });
  await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const token = await createSession(
    { userId: user.id, workspaceId: ctx.workspaceId, ip, userAgent: input.userAgent, remember: input.remember, via: input.method === "microsoft" ? "microsoft" : undefined },
    tx,
  );
  const microsoft = input.method === "microsoft";
  await writeAudit(tx, { ...ctx, ip }, {
    action: "SIGN_IN",
    resource: "users",
    resourceId: user.id,
    summary: user.name + (microsoft ? " signed in with Microsoft" : " signed in"),
    ...(microsoft ? { after: { method: "Microsoft" } } : {}),
  });
  return token;
}
