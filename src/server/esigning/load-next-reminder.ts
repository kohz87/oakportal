import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { loadReminderHistory } from "./public/load-reminder-history";
import { nextScheduledReminder } from "./public/next-scheduled-reminder";
import { signingLinkUrl } from "./public/signing-link-url";

// When the daily job will next mail a signer of this envelope: the earliest such run over the signers the job would remind (open,
// with an email address and a stored link, on an emailed envelope). Null when nothing is scheduled: not live, not emailed, past
// expiry, every signer done, or no reminder switched on. Uses the same rules as the job, so the screen and the job agree.
export async function loadNextReminder(ctx: Ctx, envelopeId: string, now: Date = new Date()): Promise<Date | null> {
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, envelopeId);
  if (!LIVE_STATUSES.includes(envelope.status) || envelope.deliveryMethod !== "EMAIL") return null;
  if (envelope.expiresAt !== null && envelope.expiresAt.getTime() <= now.getTime()) return null;
  const scoped = getScopedDb(ctx);
  const signers = (
    await scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null, status: { in: ["NOTIFIED", "VIEWED"] } },
      select: { id: true, email: true, accessTokenEncrypted: true, lastReminderAt: true, updatedAt: true },
    })
  ).filter((signer) => {
    if (!signer.email) return false;
    // A damaged stored link (or a changed key) skips that signer, as the job does; the page must still open so staff can act on it.
    try {
      return signingLinkUrl(signer.accessTokenEncrypted) !== null;
    } catch (err) {
      logUnexpectedError("Could not read a signing link for the next reminder", err);
      return false;
    }
  });
  const history = await loadReminderHistory(scoped, [envelope.id]);
  let earliest: Date | null = null;
  for (const signer of signers) {
    const past = history.get(signer.id);
    const next = nextScheduledReminder({
      now,
      lastReminderAt: signer.lastReminderAt,
      updatedAt: signer.updatedAt,
      frequencyDays: envelope.reminderFrequencyDays,
      maxCount: envelope.reminderMaxCount,
      regularCount: past?.regularCount ?? 0,
      expiresAt: envelope.expiresAt,
      warningDays: envelope.expiryWarningDays,
      expirySent: past?.expirySent ?? false,
    });
    if (next && (earliest === null || next.getTime() < earliest.getTime())) earliest = next;
  }
  return earliest;
}
