import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ACCESS_CODE_MAX_ATTEMPTS } from "./access-code";
import { writeSigningEvent } from "./write-signing-event";

// Locks a signer's code after the last wrong try, and ends open sessions. The write is guarded: it only happens while the
// code the try was counted against is still stored and the counter is still at the limit, so a staff unlock that lands
// first (it clears the code and resets the counter) is not undone by a try that was already in flight. True when locked.
export async function lockAccessCode(
  ctx: Ctx,
  input: { recipientId: string; envelopeId: string; accessCodeHash: string; attempts: number; ip: string | null; userAgent: string | null },
): Promise<boolean> {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const locked = await tx.esigningEnvelopeRecipient.updateMany({
      where: {
        id: input.recipientId,
        workspaceId: ctx.workspaceId,
        accessCodeHash: input.accessCodeHash,
        accessCodeAttempts: { gte: ACCESS_CODE_MAX_ATTEMPTS },
      },
      data: { accessCodeHash: null, accessCodeExpiresAt: null, sessionVersion: { increment: 1 } },
    });
    if (locked.count !== 1) return false;
    await writeSigningEvent(tx, ctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: "ACCESS_CODE_LOCKED",
      ip: input.ip,
      userAgent: input.userAgent,
      metadata: { attempts: input.attempts },
    });
    return true;
  });
}
