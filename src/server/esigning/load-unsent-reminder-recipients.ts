import type { ScopedTx } from "@/lib/db/scoped-types";

// The signers who had a reminder recorded while email was not set up (mail off). The daily job counts these to stop an unlimited
// schedule after one unsent reminder. Null recipients are dropped.
export async function loadUnsentReminderRecipients(
  scoped: Pick<ScopedTx, "esigningEnvelopeEvent">,
  envelopeIds: readonly string[],
): Promise<Set<string>> {
  const recipients = new Set<string>();
  if (envelopeIds.length === 0) return recipients;
  const events = await scoped.esigningEnvelopeEvent.findMany({
    where: {
      envelopeId: { in: [...envelopeIds] },
      action: { in: ["REMINDER_SENT", "EXPIRY_REMINDER_SENT"] },
      metadata: { path: ["mailOff"], equals: true },
    },
    select: { recipientId: true },
  });
  for (const event of events)
    if (event.recipientId) recipients.add(event.recipientId);
  return recipients;
}
