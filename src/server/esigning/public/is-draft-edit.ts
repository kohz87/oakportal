import { SENT_CHANGE_LABELS } from "../sent-changes";

// A CORRECTED event is a draft edit when it was written before the envelope was first sent (building the envelope in the
// wizard). One written after the first send is a real correction of a sent envelope. A change listed in SENT_CHANGE_LABELS
// (an unlock, an email fix, a new expiry or new reminder settings) is neither: each stands as its own line.
export function isDraftEdit(action: string, change: string | null, at: Date, firstSentAt: Date | null): boolean {
  if (action !== "CORRECTED" || (change !== null && SENT_CHANGE_LABELS[change] !== undefined)) return false;
  return firstSentAt === null || at.getTime() < firstSentAt.getTime();
}
