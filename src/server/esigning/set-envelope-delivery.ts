import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { accessModeFor } from "./access-mode-for";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { setEnvelopeDeliverySchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

const DEFAULT_REMINDER_DAYS = 3;
// The days meant by the older on/off input.
const EXPIRY_WARNING_DAYS = 2;

// Delivery and completion rules of a draft. Reminders are off when remindersEnabled is false (frequency stored as null).
// A number of expiry days is stored as it is, with no date: the date is worked out when the envelope is sent.
export async function setEnvelopeDelivery(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(setEnvelopeDeliverySchema, input);
  if (!agentActPasses(ctx, "prepare_envelope")) personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const beforeDays = data.remindBeforeDays !== undefined ? data.remindBeforeDays : data.remindBeforeExpiry ? EXPIRY_WARNING_DAYS : null;
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, removedAt: null },
    select: { id: true, requiresAccessCode: true },
  });
  await scoped.$transaction(async (tx) => {
    await tx.esigningEnvelope.update({
      where: { id: envelope.id },
      data: {
        deliveryMethod: data.deliveryMethod,
        emailSubject: data.emailSubject,
        message: data.emailMessage,
        expiryDays: data.expiryDays,
        expiresAt: data.expiryDays ? null : data.expiresAt,
        // There is nothing to remind before when the links never expire.
        expiryWarningDays: data.expiryDays || data.expiresAt ? beforeDays : null,
        reminderFrequencyDays: data.remindersEnabled ? (data.reminderEveryDays ?? DEFAULT_REMINDER_DAYS) : null,
        reminderMaxCount: data.remindersEnabled ? data.reminderMaxCount : null,
        notifySignersOnCompletion: data.notifySignersOnCompletion,
        copyCcOnCompletion: data.copyCcOnCompletion,
        ...(data.saveToSharePoint === undefined ? {} : { saveToSharePoint: data.saveToSharePoint }),
      },
    });
    for (const recipient of recipients) {
      await tx.esigningEnvelopeRecipient.update({
        where: { id: recipient.id },
        data: { accessMode: accessModeFor(data.deliveryMethod, recipient.requiresAccessCode) },
      });
    }
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DELIVERY_SET",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Set delivery for " + envelope.title + " to " + data.deliveryMethod,
    });
    await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", metadata: { change: "delivery" } });
  });
  return { ok: true };
}
