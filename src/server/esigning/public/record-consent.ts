import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { writeSigningEvent } from "./write-signing-event";

// Records that the signer agreed to the electronic-signature consent, with the time, IP and browser.
export async function recordConsent(
  ctx: Ctx,
  input: { recipientId: string; envelopeId: string; ip: string | null; userAgent: string | null; now: Date },
): Promise<void> {
  const db = getScopedDb(ctx);
  await db.$transaction(async (tx) => {
    const done = await tx.esigningEnvelopeRecipient.updateMany({
      where: { id: input.recipientId, workspaceId: ctx.workspaceId, consentedAt: null, status: { notIn: ["SIGNED", "DECLINED"] } },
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
    });
  });
}
