// A CORRECTED event is a draft edit when it was written before the envelope was first sent (building the envelope in the
// wizard). One written after the first send is a real correction of a sent envelope. An unlock or an email fix is neither:
// each stands as its own line.
export function isDraftEdit(action: string, change: string | null, at: Date, firstSentAt: Date | null): boolean {
  if (action !== "CORRECTED" || change === "unlocked" || change === "email") return false;
  return firstSentAt === null || at.getTime() < firstSentAt.getTime();
}
