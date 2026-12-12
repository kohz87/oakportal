import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { activateRecipient } from "./activate-recipient";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { buildSigningLink } from "./build-signing-link";
import { buildSigningMail } from "./build-signing-mail";
import { claimReminderSlot, type ReminderSlot } from "./claim-reminder-slot";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { recordMailProblem } from "./record-mail-problem";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { writeEnvelopeEvent } from "./write-envelope-event";
import { envelopeOnlySchema } from "./schemas";
import { signingBaseUrl } from "./signing-base-url";
import { withSendGuard } from "./with-send-guard";

export const REMINDER_ACTION = "ESIGNING_REMINDERS_SENT";

export interface RemindSignersResult {
  reminded: number;
  // Signers whose email could not be sent. Their link is unchanged; they still hold it.
  emailFailed: string[];
  // Signers whose email may have gone out (counted in reminded). Staff should check Sent Items in the shared mailbox.
  maybeSent: string[];
  // Signers left out because they were emailed in the last hour, with when each can be reminded again.
  skipped: { name: string; nextAt: Date }[];
}

// Emails every signer who is still waiting to sign their existing link again: the link is not changed, so the one a signer
// already has keeps working, and an access-code lockout is not lifted (only an explicit new link does that). A new link is
// minted only for a signer who has none. Each signer is emailed at most once an hour, whichever way it was started: those
// inside their hour are skipped, and when all are the run is refused. A failed email is reported by name; its signer keeps the
// link they have and can be reminded again at once.
export async function remindSigners(ctx: Ctx, input: unknown): Promise<RemindSignersResult> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  if (!agentActPasses(ctx, "remind_signers")) personUserId(ctx, "send signing reminders");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can send reminders.");
  assertNotLapsed(envelope);
  if (envelope.deliveryMethod !== "EMAIL") throw new ConflictError("This envelope is not sent by email. Copy a signer's link and send it yourself.");

  // Three short steps, with the mail outside any transaction: (1) claim each signer's hour and find or mint the link, (2) send,
  // (3) record the outcome; a mail that did not go out gives the hour back. withSendGuard stops a double click.
  return withSendGuard("remind-signers:" + envelope.id, async () => {
    const scoped = getScopedDb(ctx);
    const prepared = await scoped.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"remind-signers:" + envelope.id}))`;
        const waiting = await tx.esigningEnvelopeRecipient.findMany({
          where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null, status: { in: ["NOTIFIED", "VIEWED"] }, email: { not: null } },
          select: { id: true, name: true, email: true, status: true, accessTokenEncrypted: true },
        });
        if (waiting.length === 0) throw new ConflictError("No signer with an email address is waiting to sign.");
        const links: { id: string; name: string; email: string; link: string; slot: ReminderSlot }[] = [];
        const skipped: RemindSignersResult["skipped"] = [];
        const now = new Date();
        for (const signer of waiting) {
          const claim = await claimReminderSlot(tx, ctx.workspaceId, signer.id, now);
          if (!claim.claimed) {
            if (claim.nextAt) skipped.push({ name: signer.name, nextAt: claim.nextAt });
            continue;
          }
          const token = signer.accessTokenEncrypted ? decryptText(signer.accessTokenEncrypted) : await activateRecipient(tx, ctx, envelope.id, signer, "reminder");
          links.push({ id: signer.id, name: signer.name, email: signer.email ?? "", link: buildSigningLink(base, token), slot: claim.slot });
        }
        if (links.length === 0) {
          const next = new Date(Math.min(...skipped.map((entry) => entry.nextAt.getTime())));
          if (skipped.length === 0) throw new ConflictError("No signer with an email address is waiting to sign.");
          throw new ConflictError("Every waiting signer was emailed in the last hour. The next can be reminded after " + formatDateTimeSgt(next) + ".");
        }
        return { links, skipped };
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
    const emailFailed: string[] = [];
    const maybeSent: string[] = [];
    const deliveredIds: string[] = [];
    const maybeSentIds = new Set<string>();
    for (const signer of prepared.links) {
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
        deliveredIds.push(signer.id);
      } catch (err) {
        // A send that may have gone out counts as delivered: it starts the hour's wait, so no click mails the signer again at once.
        if (isMailMaybeSent(err)) {
          deliveredIds.push(signer.id);
          maybeSent.push(signer.name);
          maybeSentIds.add(signer.id);
          continue;
        }
        emailFailed.push(signer.name);
        await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: signer.id, mail: "reminder", slot: signer.slot });
      }
    }
    if (deliveredIds.length > 0) {
      await scoped.$transaction(
        async (tx) => {
          // A distinct event, so the envelope trail is complete while the automatic reminder cap (which counts REMINDER_SENT) is unchanged.
          for (const recipientId of deliveredIds) {
            const metadata = maybeSentIds.has(recipientId) ? { maybeSent: true } : undefined;
            await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "MANUAL_REMINDER_SENT", recipientId, metadata });
          }
          await writeAudit(tx, ctx, {
            action: REMINDER_ACTION,
            resource: "esigning",
            resourceId: envelope.id,
            summary:
              "Sent a reminder to " + deliveredIds.length + " signer" + (deliveredIds.length === 1 ? "" : "s") + " of " + envelope.title +
              (maybeSent.length > 0 ? " (" + maybeSent.length + " may have been sent: " + maybeSent.join(", ") + ")" : ""),
            after: { signers: deliveredIds.length, maybeSent: maybeSent.length },
          });
        },
        { timeout: 30_000, maxWait: 10_000 },
      );
    }
    return { reminded: deliveredIds.length, emailFailed, maybeSent, skipped: prepared.skipped };
  });
}
