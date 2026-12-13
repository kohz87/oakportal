import type { ScopedTx } from "@/lib/db/scoped-types";

export interface ReminderHistory {
  /** Regular automatic reminders sent; only these count towards the limit. */
  regularCount: number;
  /** The one reminder before expiry has gone out for the expiry date the envelope has now. */
  expirySent: boolean;
}

// The change staff make when they move the expiry of an envelope that is out (metadata.change of a CORRECTED event).
export const EXPIRY_CHANGED = "expiry_changed";

// What the reminder rules need to know about each signer's past reminders, by recipient id (a signer with none is absent).
// A reminder before expiry sent before the expiry was moved does not count: the new date gets its own.
export async function loadReminderHistory(db: Pick<ScopedTx, "esigningEnvelopeEvent">, envelopeIds: readonly string[]): Promise<Map<string, ReminderHistory>> {
  const history = new Map<string, ReminderHistory>();
  if (envelopeIds.length === 0) return history;
  const events = await db.esigningEnvelopeEvent.findMany({
    where: {
      envelopeId: { in: [...envelopeIds] },
      OR: [
        { action: { in: ["REMINDER_SENT", "EXPIRY_REMINDER_SENT"] } },
        { action: "CORRECTED", metadata: { path: ["change"], equals: EXPIRY_CHANGED } },
      ],
    },
    select: { envelopeId: true, recipientId: true, action: true, createdAt: true },
  });
  const movedAt = new Map<string, number>();
  for (const event of events) {
    if (event.action === "CORRECTED") movedAt.set(event.envelopeId, Math.max(movedAt.get(event.envelopeId) ?? 0, event.createdAt.getTime()));
  }
  for (const event of events) {
    if (event.action === "CORRECTED" || !event.recipientId) continue;
    const entry = history.get(event.recipientId) ?? { regularCount: 0, expirySent: false };
    if (event.action === "REMINDER_SENT") entry.regularCount++;
    else if (event.createdAt.getTime() > (movedAt.get(event.envelopeId) ?? 0)) entry.expirySent = true;
    history.set(event.recipientId, entry);
  }
  return history;
}
