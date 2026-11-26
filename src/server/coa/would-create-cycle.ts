// True when making accountId a child of candidateParentId would put it under itself.
// parentOf maps each account to its current parent (null at the top). Walks up from the candidate parent.
export function wouldCreateCycle(
  accountId: string,
  candidateParentId: string,
  parentOf: ReadonlyMap<string, string | null>,
): boolean {
  const seen = new Set<string>();
  let current: string | null | undefined = candidateParentId;
  while (current) {
    if (current === accountId) return true;
    if (seen.has(current)) return false;
    seen.add(current);
    current = parentOf.get(current);
  }
  return false;
}
