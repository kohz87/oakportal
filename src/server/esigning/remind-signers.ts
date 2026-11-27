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
import { writeEnvelopeEvent } from "./write-envelope-event";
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
// minted only for a signer who has none. Once per envelope per hour, counted only for runs where a reminder was delivered. A
// failed email is reported by name; its signer keeps the link they have.
export async function remindSigners(ctx: Ctx, input: unknown): Promise<RemindSignersResult> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "send signing reminders");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can send reminders.");
  if (envelope.expiresAt && envelope.expiresAt.getTime() <= Date.now()) throw new ConflictError("This envelope has expired.");
  if (envelope.deliveryMethod !== "EMAIL") throw new ConflictError("This envelope is not sent by email. Copy a signer's link and send it yourself.");

  // The advisory lock stays held until the mail has gone out, so parallel clicks cannot all pass the check below, and the throttle
  // row is written only if at least one reminder was delivered: a run where every mail failed does not use up the hour.
  return getScopedDb(ctx).$transaction(
    async (tx) => {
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
      const emailFailed: string[] = [];
      const deliveredIds: string[] = [];
      for (const signer of waiting) {
        const token = signer.accessTokenEncrypted ? decryptText(signer.accessTokenEncrypted) : await activateRecipient(tx, ctx, envelope.id, signer);
        const mail = buildSigningMail({
          title: envelope.title,
          recipientName: signer.name,
          subject: envelope.emailSubject,
          message: envelope.message,
          link: buildSigningLink(base, token),
          expiresAt: envelope.expiresAt,
        });
        try {
          await sendMail(ctx, { to: [signer.email ?? ""], subject: "Reminder: " + mail.subject, text: mail.text });
          deliveredIds.push(signer.id);
        } catch {
          emailFailed.push(signer.name);
        }
      }
      if (deliveredIds.length > 0) {
        await tx.esigningEnvelopeRecipient.updateMany({ where: { id: { in: deliveredIds } }, data: { lastReminderAt: new Date() } });
        // A distinct event, so the envelope trail is complete while the automatic reminder cap (which counts REMINDER_SENT) is unchanged.
        for (const recipientId of deliveredIds) await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "MANUAL_REMINDER_SENT", recipientId });
        await writeAudit(tx, ctx, {
          action: REMINDER_ACTION,
          resource: "esigning",
          resourceId: envelope.id,
          summary: "Sent a reminder to " + deliveredIds.length + " signer" + (deliveredIds.length === 1 ? "" : "s") + " of " + envelope.title,
          after: { signers: deliveredIds.length },
        });
      }
      return { reminded: deliveredIds.length, emailFailed };
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
