import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { sendMail } from "@/lib/mail/send-mail";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { activateRecipient } from "./activate-recipient";
import { assertEnvelopeState } from "./assert-envelope-state";
import { buildSigningLink } from "./build-signing-link";
import { buildSigningMail } from "./build-signing-mail";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";
import { signingBaseUrl } from "./signing-base-url";

export const REMINDER_ACTION = "ESIGNING_REMINDERS_SENT";
const REMINDER_WINDOW_MS = 60 * 60 * 1000;

export interface RemindSignersResult {
  reminded: number;
  // Signers whose email could not be sent. Their link is unchanged; they still hold it.
  emailFailed: string[];
}

// Emails every signer who is still waiting to sign their existing link again: the link is not changed, so the one a signer
// already has keeps working, and an access-code lockout is not lifted (only an explicit new link does that). A new link is
// minted only for a signer who has none. Once per envelope per hour. The throttle check, any minting and the audit row are one
// transaction; the emails go out after it commits, and a failed email is reported by name.
export async function remindSigners(ctx: Ctx, input: unknown): Promise<RemindSignersResult> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "send signing reminders");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can send reminders.");
  if (envelope.expiresAt && envelope.expiresAt.getTime() <= Date.now()) throw new ConflictError("This envelope has expired.");
  if (envelope.deliveryMethod !== "EMAIL") throw new ConflictError("This envelope is not sent by email. Copy a signer's link and send it yourself.");

  const due = await getScopedDb(ctx).$transaction(async (tx) => {
    // One reminder run at a time per envelope, so parallel clicks cannot all pass the check below.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"remind-signers:" + envelope.id}))`;
    const recent = await tx.auditLog.count({
      where: { action: REMINDER_ACTION, resource: "esigning", resourceId: envelope.id, at: { gte: new Date(Date.now() - REMINDER_WINDOW_MS) } },
    });
    if (recent > 0) throw new ConflictError("Reminders for this envelope were already sent in the last hour.");
    const waiting = await tx.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null, status: { in: ["NOTIFIED", "VIEWED"] }, email: { not: null } },
      select: { id: true, name: true, email: true, status: true, accessTokenEncrypted: true },
    });
    if (waiting.length === 0) throw new ConflictError("No signer with an email address is waiting to sign.");
    const now = new Date();
    const out: { name: string; email: string; link: string }[] = [];
    for (const signer of waiting) {
      const token = signer.accessTokenEncrypted ? decryptText(signer.accessTokenEncrypted) : await activateRecipient(tx, ctx, envelope.id, signer);
      await tx.esigningEnvelopeRecipient.update({ where: { id: signer.id }, data: { lastReminderAt: now } });
      out.push({ name: signer.name, email: signer.email ?? "", link: buildSigningLink(base, token) });
    }
    await writeAudit(tx, ctx, {
      action: REMINDER_ACTION,
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Sent a reminder to " + out.length + " signer" + (out.length === 1 ? "" : "s") + " of " + envelope.title,
      after: { signers: out.length },
    });
    return out;
  });

  const emailFailed: string[] = [];
  for (const signer of due) {
    const mail = buildSigningMail({
      title: envelope.title,
      recipientName: signer.name,
      subject: envelope.emailSubject,
      message: envelope.message,
      link: signer.link,
      expiresAt: envelope.expiresAt,
    });
    try {
      await sendMail(ctx, { to: [signer.email], subject: "Reminder: " + mail.subject, text: mail.text });
    } catch {
      emailFailed.push(signer.name);
    }
  }
  return { reminded: due.length - emailFailed.length, emailFailed };
}
