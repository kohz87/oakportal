import type { ScopedTx } from "@/lib/db/scoped-types";
import type { ReminderSlot } from "./claim-reminder-slot";

// Puts a signer's reminder slot back after a mail that definitely did not go out. A later claim is never undone:
// the update only matches while the claim this slot made is still the one on the row.
export async function releaseReminderSlot(tx: ScopedTx, workspaceId: string, slot: ReminderSlot): Promise<void> {
  await tx.esigningEnvelopeRecipient.updateMany({
    where: { id: slot.recipientId, workspaceId, lastReminderAt: slot.claimedAt },
    data: { lastReminderAt: slot.previous, updatedAt: slot.updatedAt },
  });
}
