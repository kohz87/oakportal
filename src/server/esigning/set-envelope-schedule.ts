import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { EXPIRY_CHANGED } from "./public/load-reminder-history";
import { personUserId } from "./person-user-id";
import { resolveNewExpiry } from "./resolve-new-expiry";
import { REMINDERS_CHANGED } from "./sent-changes";
import { scheduleAuditSummary } from "./schedule-audit-summary";
import { setEnvelopeScheduleSchema } from "./set-envelope-schedule-schema";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Reminders turned on from off, with no limit set before, get this many reminders at most, so they cannot mail for ever.
const MAX_REMINDERS_WHEN_TURNED_ON = 5;

// Changes the expiry and the reminder settings of a sent or in-progress envelope. Sends no mail and touches no link or session:
// the signers keep what they have, and mails already sent show the old date. The update is conditional on the expiry the change
// was checked against, and on the envelope still being live and not past its expiry, so it cannot race the expiry job.
export async function setEnvelopeSchedule(ctx: Ctx, input: unknown): Promise<{ ok: true; changed: boolean }> {
  const data = parseOrThrow(setEnvelopeScheduleSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can be changed here.");
  assertNotLapsed(envelope);

  const now = new Date();
  const newExpiry = data.expiry ? resolveNewExpiry(data.expiry, envelope.expiresAt, now) : envelope.expiresAt;
  const expiryChanged = (newExpiry?.getTime() ?? null) !== (envelope.expiresAt?.getTime() ?? null);
  const every = data.reminderEveryDays !== undefined ? data.reminderEveryDays : envelope.reminderFrequencyDays;
  const everyChanged = every !== envelope.reminderFrequencyDays;
  if (newExpiry === null && data.remindBeforeDays) throw new ValidationError("Set an expiry first.");
  // Removing the expiry leaves the reminder before it nothing to count to, so that save turns it off. Links shared by hand get no reminder mail
  // at all, so a value the wizard stored for one is left alone: removing its expiry is not a reminder change.
  const emailed = envelope.deliveryMethod === "EMAIL";
  const kept = data.remindBeforeDays !== undefined ? data.remindBeforeDays : envelope.expiryWarningDays;
  const before = expiryChanged && newExpiry === null && emailed ? null : kept;
  const beforeChanged = before !== envelope.expiryWarningDays;
  if ((everyChanged || beforeChanged) && !emailed) {
    throw new ValidationError("Manual link: no reminder emails are sent.");
  }
  const remindersChanged = everyChanged || beforeChanged;
  if (!expiryChanged && !remindersChanged) return { ok: true, changed: false };

  const update: Prisma.EsigningEnvelopeUpdateManyMutationInput = {};
  if (expiryChanged) {
    update.expiresAt = newExpiry;
    update.expiryDays = null;
  }
  if (everyChanged) {
    update.reminderFrequencyDays = every;
    if (every !== null && envelope.reminderFrequencyDays === null && envelope.reminderMaxCount === null) {
      update.reminderMaxCount = MAX_REMINDERS_WHEN_TURNED_ON;
    }
  }
  if (beforeChanged) update.expiryWarningDays = before;

  const scoped = getScopedDb(ctx);
  await scoped.$transaction(async (tx) => {
    const claimed = await tx.esigningEnvelope.updateMany({
      where: {
        id: envelope.id,
        status: { in: LIVE_STATUSES },
        expiresAt: envelope.expiresAt,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      data: update,
    });
    if (claimed.count !== 1) throw new ConflictError("This envelope changed while you were saving. Reload and try again.");
    if (expiryChanged) {
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: envelope.id,
        action: "CORRECTED",
        metadata: {
          change: EXPIRY_CHANGED,
          expiresBefore: envelope.expiresAt?.toISOString() ?? null,
          expiresAfter: newExpiry?.toISOString() ?? null,
        },
      });
    }
    if (remindersChanged) {
      await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", metadata: { change: REMINDERS_CHANGED } });
    }
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SCHEDULE_CHANGED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: scheduleAuditSummary({ title: envelope.title, expiryChanged, newExpiry, remindersChanged }),
      before: { expiresAt: envelope.expiresAt?.toISOString() ?? null, reminderFrequencyDays: envelope.reminderFrequencyDays, expiryWarningDays: envelope.expiryWarningDays },
      after: { expiresAt: newExpiry?.toISOString() ?? null, reminderFrequencyDays: every, expiryWarningDays: before },
    });
  });
  return { ok: true, changed: true };
}
