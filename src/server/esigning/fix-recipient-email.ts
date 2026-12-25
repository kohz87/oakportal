import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { mintRecipientToken } from "./mint-recipient-token";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { discardDraftFiles } from "./public/discard-draft-files";
import { takeDrafts } from "./public/take-drafts";
import { takeSigningLock } from "./public/take-signing-lock";
import { fixRecipientEmailSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

const RESPONDED = "This signer has already responded, so the email cannot change.";

// Corrects a waiting signer's email after sending. The signer's old link, pending code and sessions stop working in the
// same transaction. Follow with resendToRecipient to send the link to the new address.
export async function fixRecipientEmail(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(fixRecipientEmailSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can have a signer email corrected.");
  assertNotLapsed(envelope);
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: data.recipientId, envelopeId: envelope.id, removedAt: null },
    select: { id: true, name: true, email: true, status: true, accessTokenHash: true },
  });
  if (!recipient) throw new NotFoundError("Signer not found.");
  if (recipient.status === "SIGNED" || recipient.status === "DECLINED") {
    throw new ConflictError(RESPONDED);
  }
  if (recipient.email === data.email) return { ok: true };
  let draftFileIds: string[] = [];
  try {
    draftFileIds = await scoped.$transaction(async (tx) => {
      // The signing lock, so a save from the old link cannot land after its drafts are cleared, and what is read next is final.
      await takeSigningLock(tx, envelope.id);
      const live = await tx.esigningEnvelope.count({ where: { id: envelope.id, status: { in: LIVE_STATUSES } } });
      if (live !== 1) throw new ConflictError("Only a sent or in-progress envelope can have a signer email corrected.");
      // The old address may have the link or a pending code: change the link, drop the code, end open sessions.
      const minted = recipient.accessTokenHash ? mintRecipientToken() : null;
      const corrected = await tx.esigningEnvelopeRecipient.updateMany({
        where: { id: recipient.id, status: { notIn: ["SIGNED", "DECLINED"] }, removedAt: null },
        data: {
          email: data.email,
          // The new address may be another person, who has opened nothing and agreed to nothing. The trail keeps what the one before did.
          consentedAt: null,
          consentIp: null,
          consentUserAgent: null,
          viewedAt: null,
          accessCodeHash: null,
          accessCodeExpiresAt: null,
          // The new address has not been sent anything yet, so the hourly resend limit starts again.
          lastReminderAt: null,
          sessionVersion: { increment: 1 },
          ...(minted ? { accessTokenHash: minted.hash, accessTokenEncrypted: minted.encrypted } : {}),
        },
      });
      if (corrected.count !== 1) throw new ConflictError(RESPONDED);
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: envelope.id,
        action: "CORRECTED",
        recipientId: recipient.id,
        metadata: { change: "email" },
      });
      await writeAudit(tx, ctx, {
        action: "ESIGNING_RECIPIENT_EMAIL_CORRECTED",
        resource: "esigning",
        resourceId: envelope.id,
        summary: "Corrected the email for " + recipient.name,
        before: { email: recipient.email },
        after: { email: data.email },
      });
      // The new address may be another person: they must not see what was typed at the old one.
      return takeDrafts(tx, { recipientId: recipient.id });
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("Another signer already uses this email address.");
    }
    throw err;
  }
  await discardDraftFiles(ctx, draftFileIds);
  return { ok: true };
}
