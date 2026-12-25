import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { writeSigningEvent } from "./write-signing-event";

// Records that the signer agreed to the electronic-signature consent, with the time, IP and browser.
export async function recordConsent(
  ctx: Ctx,
  input: { recipientId: string; envelopeId: string; sessionVersion: number; accessVerified?: boolean; ip: string | null; userAgent: string | null; now: Date; portal?: { userId: string } | null },
): Promise<void> {
  const db = getScopedDb(ctx);
  // Holding only the link is not enough where a code is required: consent is the signer's own act, so the code comes first.
  const recipient = await db.esigningEnvelopeRecipient.findFirst({ where: { id: input.recipientId }, select: { requiresAccessCode: true } });
  if (recipient?.requiresAccessCode && !input.accessVerified) throw new ConflictError("Enter the code we sent you first.");
  await db.$transaction(async (tx) => {
    const done = await tx.esigningEnvelopeRecipient.updateMany({
      // A page read before the email was corrected belongs to somebody else: its version no longer matches.
      where: { id: input.recipientId, workspaceId: ctx.workspaceId, sessionVersion: input.sessionVersion, consentedAt: null, status: { notIn: ["SIGNED", "DECLINED"] } },
      data: {
        consentedAt: input.now,
        consentIp: input.ip,
        consentUserAgent: input.userAgent,
        viewedAt: input.now,
      },
    });
    if (done.count === 0) throw new ConflictError("Consent was already recorded or this link is closed.");
    await writeSigningEvent(tx, ctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: "CONSENTED",
      ip: input.ip,
      userAgent: input.userAgent,
      // Opened through the staff hand-off, so the trail and the certificate can say so.
      metadata: input.portal ? { access: "oakportal", portalUserId: input.portal.userId } : undefined,
    });
  });
}
