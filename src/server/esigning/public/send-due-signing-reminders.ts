import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { signingLinkUrl } from "./signing-link-url";
import { writeSigningEvent } from "./write-signing-event";
import { DAY_MS } from "@/lib/time/ms-constants";


// Reminds open signers of an envelope whose reminder interval has passed. Stops after reminderMaxCount reminders.
// The ctx is a system ctx built by the job. Returns how many reminders were sent. A sent reminder is recorded as an event, so a second run does not repeat it.
export async function sendDueSigningReminders(ctx: Ctx, envelopeId: string, now: Date): Promise<number> {
  const workspaceId = ctx.workspaceId;
  const scoped = getScopedDb(ctx);
  const db = scoped;
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId } });
  if (!envelope || !envelope.reminderFrequencyDays || envelope.deletedAt) return 0;
  if (envelope.status !== "SENT" && envelope.status !== "IN_PROGRESS") return 0;
  if (envelope.expiresAt && envelope.expiresAt.getTime() <= now.getTime()) return 0;
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, type: "SIGNER", removedAt: null, status: { in: ["NOTIFIED", "VIEWED"] } },
  });
  let sent = 0;
  for (const r of recipients) {
    if (!r.email) continue;
    const reference = r.lastReminderAt ?? r.updatedAt;
    if (now.getTime() - reference.getTime() < envelope.reminderFrequencyDays * DAY_MS) continue;
    const count = await scoped.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId: r.id, action: "REMINDER_SENT" } });
    if (envelope.reminderMaxCount !== null && count >= envelope.reminderMaxCount) continue;
    const url = signingLinkUrl(r.accessTokenEncrypted);
    if (!url || envelope.deliveryMethod !== "EMAIL") continue;
    try {
      await sendMail(ctx, {
        to: [r.email],
        subject: "Reminder: please sign " + envelope.title,
        text: "Hello " + r.name + ",\n\nThis is a reminder to sign: " + url,
      });
    } catch (err) {
      // A send that may have gone out is recorded as sent, so the next run does not mail the signer again.
      if (!isMailMaybeSent(err)) throw err;
    }
    await db.$transaction(async (tx) => {
      await tx.esigningEnvelopeRecipient.updateMany({ where: { id: r.id, workspaceId }, data: { lastReminderAt: now } });
      await writeSigningEvent(tx, ctx, { envelopeId, recipientId: r.id, action: "REMINDER_SENT", ip: null, userAgent: null });
    });
    sent++;
  }
  return sent;
}
