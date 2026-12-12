import type { ScopedTx } from "@/lib/db/scoped-types";
import { LIVE_STATUSES } from "./live-statuses";
import { REMINDER_GAP_MS, nextReminderAt } from "./next-reminder-at";

// The reminder slot of one signer: what was there before the claim, so a mail that did not go out can put it back.
export interface ReminderSlot {
  recipientId: string;
  claimedAt: Date;
  previous: Date | null;
  updatedAt: Date;
}

export type ReminderClaim = { claimed: true; slot: ReminderSlot } | { claimed: false; nextAt: Date | null };

// Takes the right to mail one signer a reminder or resend now. Judged on that signer's lastReminderAt, so the bulk button,
// a single signer and the daily job all share one hour. Call it inside a short transaction that commits before the mail goes out.
export async function claimReminderSlot(tx: ScopedTx, workspaceId: string, recipientId: string, now: Date): Promise<ReminderClaim> {
  const row = await tx.esigningEnvelopeRecipient.findFirst({
    where: {
      id: recipientId,
      workspaceId,
      removedAt: null,
      status: { in: ["NOTIFIED", "VIEWED"] },
      envelope: { status: { in: LIVE_STATUSES }, deletedAt: null },
    },
    select: { lastReminderAt: true, updatedAt: true },
  });
  if (!row) return { claimed: false, nextAt: null };
  const nextAt = nextReminderAt(row.lastReminderAt, now);
  if (nextAt !== null) return { claimed: false, nextAt };
  // updatedAt is written back on purpose: the daily job uses it as the cadence start for a signer never reminded.
  const won = await tx.esigningEnvelopeRecipient.updateMany({
    where: { id: recipientId, workspaceId, lastReminderAt: row.lastReminderAt },
    data: { lastReminderAt: now, updatedAt: row.updatedAt },
  });
  if (won.count !== 1) return { claimed: false, nextAt: new Date(now.getTime() + REMINDER_GAP_MS) };
  return { claimed: true, slot: { recipientId, claimedAt: now, previous: row.lastReminderAt, updatedAt: row.updatedAt } };
}
