import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { sendMail } from "@/lib/mail/send-mail";
import { buildSigningLinkMail } from "../build-signing-link-mail";
import { claimReminderSlot } from "../claim-reminder-slot";
import { loadSigningMailKinds } from "../load-signing-mail-kinds";
import { buildLastReminderMail } from "../mail/build-last-reminder-mail";
import { loadMailSender } from "../mail/load-mail-sender";
import { recordMailProblem } from "../record-mail-problem";
import { dueReminderKind } from "./due-reminder-kind";
import { signingLinkUrl } from "./signing-link-url";
import { writeSigningEvent } from "./write-signing-event";

// Reminds open signers of an envelope with automatic reminders on: a regular reminder once the interval has passed, up to
// reminderMaxCount, and one reminder before expiry when that switch is on (see due-reminder-kind). A signer no earlier email is
// known to have reached gets the invitation or "your turn" instead; it counts as the reminder it replaces.
// The ctx is a system ctx built by the job. Returns how many reminders were sent and how many failed. A reminder is recorded as an event, so a second run does not repeat it.
export async function sendDueSigningReminders(ctx: Ctx, envelopeId: string, now: Date): Promise<{ sent: number; failed: number }> {
  const workspaceId = ctx.workspaceId;
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId } });
  if (!envelope || !envelope.reminderFrequencyDays || envelope.deletedAt) return { sent: 0, failed: 0 };
  if (envelope.status !== "SENT" && envelope.status !== "IN_PROGRESS") return { sent: 0, failed: 0 };
  if (envelope.expiresAt && envelope.expiresAt.getTime() <= now.getTime()) return { sent: 0, failed: 0 };
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, type: "SIGNER", removedAt: null, status: { in: ["NOTIFIED", "VIEWED"] } },
  });
  const sender = await loadMailSender(ctx, envelope);
  // Only used to stop an unlimited schedule repeating into the local outbox; if it cannot be read, carry on and let the send say.
  const transportIsOutbox = (await resolveMailTransport(ctx).catch(() => null))?.kind === "outbox";
  let sent = 0;
  let failed = 0;
  for (const r of recipients) {
    // One signer's error (the database, say) is logged and counted, and the others are still reminded.
    try {
      const url = signingLinkUrl(r.accessTokenEncrypted);
      if (!r.email || !url || envelope.deliveryMethod !== "EMAIL") continue;
      const events = { envelopeId, recipientId: r.id };
      const kind = dueReminderKind({
        now,
        lastReminderAt: r.lastReminderAt,
        updatedAt: r.updatedAt,
        frequencyDays: envelope.reminderFrequencyDays,
        maxCount: envelope.reminderMaxCount,
        // Only the regular reminders count towards the limit.
        regularCount: await scoped.esigningEnvelopeEvent.count({ where: { ...events, action: "REMINDER_SENT" } }),
        expiresAt: envelope.expiresAt,
        warningDays: envelope.expiryWarningDays,
        expirySent: (await scoped.esigningEnvelopeEvent.count({ where: { ...events, action: "EXPIRY_REMINDER_SENT" } })) > 0,
      });
      if (!kind) continue;
      // With no limit and email not set up, one unsent reminder is recorded and no more. They resume once email is set up.
      if (kind === "regular" && !envelope.reminderMaxCount && transportIsOutbox) {
        const unsent = await scoped.esigningEnvelopeEvent.count({
          where: { ...events, action: { in: ["REMINDER_SENT", "EXPIRY_REMINDER_SENT"] }, metadata: { path: ["mailOff"], equals: true } },
        });
        if (unsent > 0) continue;
      }
      const mailKind = (await loadSigningMailKinds(scoped, envelope, [r.id])).get(r.id) ?? "reminder";
      const sentAs = mailKind === "reminder" ? {} : { sentAs: mailKind };
      // The signer's hour is claimed before the mail, so a reminder sent by staff at the same moment cannot double it.
      const claim = await scoped.$transaction((tx) => claimReminderSlot(tx, workspaceId, r.id, now));
      if (!claim.claimed) continue;
      const to = { recipientName: r.name, link: url, sender };
      const mail =
        kind === "expiry" && mailKind === "reminder"
          ? buildLastReminderMail({ title: envelope.title, expiresAt: envelope.expiresAt, ...to })
          : buildSigningLinkMail(mailKind, envelope, to);
      let maybeSent = false;
      let mailOff = false;
      try {
        mailOff = (await sendMail(ctx, { to: [r.email], ...mail })).mode === "outbox";
      } catch (err) {
        // A send that may have gone out is recorded as sent, so the next run does not mail the signer again. One that failed
        // is recorded, its hour given back, and the other signers are still mailed.
        if (!isMailMaybeSent(err)) {
          logger.error("signing reminder mail failed", { envelopeId, error: err instanceof Error ? err.message : "unknown" });
          await recordMailProblem(ctx, { envelopeId, recipientId: r.id, mail: "reminder", slot: claim.slot, ...sentAs });
          failed++;
          continue;
        }
        maybeSent = true;
      }
      await scoped.$transaction((tx) =>
        writeSigningEvent(tx, ctx, {
          envelopeId,
          recipientId: r.id,
          action: kind === "expiry" ? "EXPIRY_REMINDER_SENT" : "REMINDER_SENT",
          ip: null,
          userAgent: null,
          // Mail off still writes the reminder event, so the interval, the limit and the one expiry reminder move on and the job
          // does not try again every day. emailed false keeps it from being shown or certified as sent.
          metadata: maybeSent
            ? { maybeSent: true, ...sentAs }
            : mailOff
              ? { emailed: false, mailOff: true, ...sentAs }
              : mailKind === "reminder" ? undefined : sentAs,
        }),
      );
      if (!mailOff) sent++;
    } catch (err) {
      logger.error("signing reminder failed", { envelopeId, error: err instanceof Error ? err.message : "unknown" });
      failed++;
    }
  }
  return { sent, failed };
}
