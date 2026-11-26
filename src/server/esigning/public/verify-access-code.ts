import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { ACCESS_CODE_MAX_ATTEMPTS, accessCodeMatches } from "./access-code";
import { writeSigningEvent } from "./write-signing-event";

export type AccessCodeResult =
  | { kind: "ok" }
  | { kind: "wrong"; attemptsLeft: number }
  | { kind: "expired" }
  | { kind: "locked" };

// Checks the one-time code. Five wrong tries lock the code (ACCESS_CODE_LOCKED); the sender must send a new link.
// A correct code is used up on the spot.
export async function verifyAccessCode(
  ctx: Ctx,
  input: { recipientId: string; code: string; ip: string | null; userAgent: string | null; now: Date },
): Promise<AccessCodeResult> {
  const db = getScopedDb(ctx);
  const recipient = await getScopedDb(ctx).esigningEnvelopeRecipient.findFirst({ where: { id: input.recipientId } });
  if (!recipient || recipient.removedAt) throw new NotFoundError("This signing link is not active.");
  if (!recipient.requiresAccessCode) return { kind: "ok" };
  if (!recipient.accessCodeHash) {
    return recipient.accessCodeAttempts >= ACCESS_CODE_MAX_ATTEMPTS ? { kind: "locked" } : { kind: "expired" };
  }
  if (recipient.accessCodeExpiresAt && recipient.accessCodeExpiresAt.getTime() <= input.now.getTime()) {
    return { kind: "expired" };
  }
  if (accessCodeMatches(input.code.trim(), recipient.id, recipient.accessCodeHash)) {
    const used = await db.esigningEnvelopeRecipient.updateMany({
      where: { id: recipient.id, workspaceId: ctx.workspaceId, accessCodeHash: recipient.accessCodeHash },
      data: { accessCodeHash: null, accessCodeExpiresAt: null, accessCodeAttempts: 0 },
    });
    return used.count === 1 ? { kind: "ok" } : { kind: "expired" };
  }
  const attempts = recipient.accessCodeAttempts + 1;
  if (attempts >= ACCESS_CODE_MAX_ATTEMPTS) {
    await db.$transaction(async (tx) => {
      await tx.esigningEnvelopeRecipient.updateMany({
        where: { id: recipient.id, workspaceId: ctx.workspaceId },
        data: { accessCodeHash: null, accessCodeExpiresAt: null, accessCodeAttempts: attempts, sessionVersion: { increment: 1 } },
      });
      await writeSigningEvent(tx, ctx, {
        envelopeId: recipient.envelopeId,
        recipientId: recipient.id,
        action: "ACCESS_CODE_LOCKED",
        ip: input.ip,
        userAgent: input.userAgent,
        metadata: { attempts },
      });
    });
    return { kind: "locked" };
  }
  await db.esigningEnvelopeRecipient.updateMany({
    where: { id: recipient.id, workspaceId: ctx.workspaceId },
    data: { accessCodeAttempts: attempts },
  });
  return { kind: "wrong", attemptsLeft: ACCESS_CODE_MAX_ATTEMPTS - attempts };
}
