import { sendMail } from "@/lib/mail/send-mail";
import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { buildAccessCodeMail } from "../mail/build-access-code-mail";
import { ACCESS_CODE_MAX_ATTEMPTS, ACCESS_CODE_TTL_MS, generateAccessCode, hashAccessCode } from "./access-code";
import { ACCESS_CODE_LOCKED_MESSAGE } from "./access-code-locked-message";
import { CODE_REQUEST_RULE, codeRequestKey } from "./code-request-rate";
import { SIGNED_SIGNER_STATUSES } from "./signed-signer-statuses";
import { writeSigningEvent } from "./write-signing-event";

// Sends a fresh six-digit code to the signer's email. Only its salted hash is stored; the previous code is replaced.
export async function requestAccessCode(ctx: Ctx, input: { recipientId: string; ip: string | null }): Promise<{ sentTo: string }> {
  const db = getScopedDb(ctx);
  const recipient = await getScopedDb(ctx).esigningEnvelopeRecipient.findFirst({ where: { id: input.recipientId } });
  if (!recipient || recipient.removedAt) throw new NotFoundError("This signing link is not active.");
  if (!recipient.requiresAccessCode) throw new ConflictError("This signing link does not use a code.");
  if (!recipient.email) throw new ConflictError("There is no email address for this signer. Ask the sender for a new link.");
  if (recipient.status === "DECLINED") throw new ConflictError("This link is no longer active.");
  // A signer who has signed may ask again to reach the finish screen and files, unless the envelope ended without completing.
  if (recipient.status === "SIGNED") {
    const envelope = await db.esigningEnvelope.findFirst({ where: { id: recipient.envelopeId }, select: { status: true } });
    if (!envelope || !SIGNED_SIGNER_STATUSES.includes(envelope.status)) throw new ConflictError("This link is no longer active.");
  }
  if (recipient.accessCodeAttempts >= ACCESS_CODE_MAX_ATTEMPTS) {
    throw new ConflictError(ACCESS_CODE_LOCKED_MESSAGE);
  }
  const key = codeRequestKey(recipient.id);
  const limit = await checkRateLimit([{ key, ...CODE_REQUEST_RULE }]);
  if (!limit.ok) throw new ConflictError("Too many codes were requested. Try again later.");
  await recordAttempt(key);
  const code = generateAccessCode();
  const expiresAt = new Date(Date.now() + ACCESS_CODE_TTL_MS);
  await db.$transaction(async (tx) => {
    const updated = await tx.esigningEnvelopeRecipient.updateMany({
      where: { id: recipient.id, workspaceId: ctx.workspaceId, accessCodeAttempts: { lt: ACCESS_CODE_MAX_ATTEMPTS } },
      data: {
        accessCodeHash: hashAccessCode(code, recipient.id),
        accessCodeExpiresAt: expiresAt,
        sessionVersion: { increment: 1 },
      },
    });
    if (updated.count !== 1) throw new ConflictError(ACCESS_CODE_LOCKED_MESSAGE);
    await writeSigningEvent(tx, ctx, {
      envelopeId: recipient.envelopeId,
      recipientId: recipient.id,
      action: "ACCESS_CODE_SENT",
      ip: input.ip,
      userAgent: null,
    });
  });
  // The firm name only signs the mail off: the code goes out without it when it cannot be read.
  const firm = await getWorkspaceFirm(ctx.workspaceId).catch(() => null);
  await sendMail(ctx, { to: [recipient.email], ...buildAccessCodeMail({ code, firmName: firm?.name.trim() || null }) });
  return { sentTo: recipient.email };
}
