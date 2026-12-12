import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { loadEnvelopeSender } from "../mail/load-envelope-sender";

// The name the signing page may show for who sent the envelope: the sender's name, else the firm's. Only for a signer who has
// passed the access code when one is set. Null when there is nothing to show, or when the signer has not passed the code.
export async function loadSignerSenderName(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; accessVerified: boolean },
): Promise<string | null> {
  try {
    const scoped = getScopedDb(ctx);
    const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
      where: { id: input.recipientId, envelopeId: input.envelopeId },
      select: { id: true, envelopeId: true, requiresAccessCode: true },
    });
    if (!recipient) return null;
    if (recipient.requiresAccessCode && !input.accessVerified) return null;
    const envelope = await scoped.esigningEnvelope.findFirst({
      where: { id: recipient.envelopeId },
      select: { id: true, createdById: true },
    });
    if (!envelope) return null;
    const { member, firmName } = await loadEnvelopeSender(ctx, { id: envelope.id, createdById: envelope.createdById });
    return member?.name.trim() || firmName || null;
  } catch (err) {
    logUnexpectedError("Could not load who sent this envelope", err);
    return null;
  }
}
