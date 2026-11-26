// One key per unordered pair of contact ids, the same order that recordDuplicateDecision stores.
export function duplicatePairKey(firstId: string, secondId: string): string {
  return firstId < secondId ? firstId + "|" + secondId : secondId + "|" + firstId;
}
