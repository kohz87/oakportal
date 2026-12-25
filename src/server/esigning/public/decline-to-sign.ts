import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { LIVE_STATUSES } from "../live-statuses";
import { recordMailOutcome } from "../record-mail-outcome";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { discardDraftFiles } from "./discard-draft-files";
import { notifySenderOfDecline } from "./notify-sender-of-decline";
import { takeDrafts } from "./take-drafts";
import { takeSigningLock } from "./take-signing-lock";
import { loadSigningSession } from "./load-signing-session";
import { signerCtx } from "./signer-ctx";
import { writeSigningEvent } from "./write-signing-event";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// A signer declines with a reason. The whole envelope stops: its status becomes DECLINED, and the sender is told by email.
// Whether that mail went is recorded on the envelope, so the signer's page and staff never claim more than happened.
export async function declineToSign(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; sessionVersion: number; reason: string; accessVerified: boolean; ip: string | null; userAgent: string | null; now: Date },
): Promise<void> {
  const db = getScopedDb(ctx);
  const reason = input.reason.trim();
  if (reason.length < 3 || reason.length > 500) {
    throw new ValidationError("Check the reason.", { reason: ["Give a reason of 3 to 500 characters."] });
  }
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: input.accessVerified, now: input.now });
  if (session.state !== "sign" && session.state !== "consent") {
    throw new ConflictError("This document can no longer be declined here.");
  }
  // Holding only the link is not enough where a code is required: the code must have been passed first.
  if (session.recipient.requiresAccessCode && !input.accessVerified) {
    throw new ConflictError("Enter the code we sent you first.");
  }
  const sctx = signerCtx(ctx, session.recipient.name);
  const draftFileIds = await db.$transaction(async (tx) => {
    await takeSigningLock(tx, input.envelopeId);
    // The envelope first: voided or completed in the meantime, nothing is declined, written or mailed.
    const closed = await tx.esigningEnvelope.updateMany({
      where: { id: input.envelopeId, workspaceId: ctx.workspaceId, status: { in: LIVE_STATUSES } },
      data: { status: "DECLINED" },
    });
    if (closed.count !== 1) throw new ConflictError("This document can no longer be declined here.");
    const updated = await tx.esigningEnvelopeRecipient.updateMany({
      where: {
        id: input.recipientId, workspaceId: ctx.workspaceId, status: { notIn: ["SIGNED", "DECLINED"] },
        // The email may have been corrected since the page was read: the link then belongs to somebody else.
        sessionVersion: input.sessionVersion,
      },
      data: { status: "DECLINED", declinedAt: input.now, declineReason: reason },
    });
    if (updated.count !== 1) throw new ConflictError("This document is already closed for this signer.");
    await writeSigningEvent(tx, sctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: "DECLINED",
      ip: input.ip,
      userAgent: input.userAgent,
      metadata: { reason },
    });
    await writeAudit(tx, sctx, {
      action: "DECLINED",
      resource: "esigning",
      resourceId: input.envelopeId,
      summary: "Declined by a signer on envelope " + session.envelope.title,
    });
    // Nobody can sign now, so every unsigned signer's saved progress goes.
    return takeDrafts(tx, { envelopeId: input.envelopeId });
  });
  await discardDraftFiles(sctx, draftFileIds);
  let result: "sent" | "failed" | "maybe";
  let mailOff = false;
  let noSender = false;
  try {
    const notice = await notifySenderOfDecline(ctx.workspaceId, input.envelopeId, { signerName: session.recipient.name, reason });
    result = notice === "sent" ? "sent" : "failed";
    mailOff = notice === "mail-off";
    noSender = notice === "no-sender";
  } catch (error) {
    logUnexpectedError("E-signing decline notice failed", error);
    result = isMailMaybeSent(error) ? "maybe" : "failed";
  }
  await recordMailOutcome(makeSystemCtx(ctx.workspaceId, "E-signing", []), { envelopeId: input.envelopeId, mail: "decline", result, mailOff, noSender });
}
