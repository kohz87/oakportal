import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { claimReminderSlot } from "../claim-reminder-slot";
import { recordMailProblem } from "../record-mail-problem";
import { dueReminderKind } from "./due-reminder-kind";
import { signingLinkUrl } from "./signing-link-url";
import { writeSigningEvent } from "./write-signing-event";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

// Reminds open signers of an envelope with automatic reminders on: a regular reminder once the interval has passed, up to
// reminderMaxCount, and one reminder before expiry when that switch is on (see due-reminder-kind).
// The ctx is a system ctx built by the job. Returns how many reminders were sent and how many failed. A sent reminder is recorded as an event, so a second run does not repeat it.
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
      // The signer's hour is claimed before the mail, so a reminder sent by staff at the same moment cannot double it.
      const claim = await scoped.$transaction((tx) => claimReminderSlot(tx, workspaceId, r.id, now));
      if (!claim.claimed) continue;
      const expiryLine = kind === "expiry" && envelope.expiresAt ? "\n\nThis link expires on " + formatDateTimeSgt(envelope.expiresAt) + "." : "";
      let maybeSent = false;
      try {
        await sendMail(ctx, {
          to: [r.email],
          subject: "Reminder: please sign " + envelope.title,
          text: "Hello " + r.name + ",\n\nThis is a reminder to sign: " + url + expiryLine,
        });
      } catch (err) {
        // A send that may have gone out is recorded as sent, so the next run does not mail the signer again. One that failed
        // is recorded, its hour given back, and the other signers are still mailed.
        if (!isMailMaybeSent(err)) {
          logger.error("signing reminder mail failed", { envelopeId, error: err instanceof Error ? err.message : "unknown" });
          await recordMailProblem(ctx, { envelopeId, recipientId: r.id, mail: "reminder", slot: claim.slot });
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
          metadata: maybeSent ? { maybeSent: true } : undefined,
        }),
      );
      sent++;
    } catch (err) {
      logger.error("signing reminder failed", { envelopeId, error: err instanceof Error ? err.message : "unknown" });
      failed++;
    }
  }
  return { sent, failed };
}
