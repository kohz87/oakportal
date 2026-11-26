export interface StoredDuplicateDecision {
  leftContactId: string;
  rightContactId: string;
  decision: string;
  leftFingerprint: string;
  rightFingerprint: string;
}

// Removes candidates the person already ruled out ("Not the same person") while both records are unchanged.
// A decision stores the fingerprints of both records; if either has changed since, the candidate comes back.
export function hideDecidedCandidates<T extends { contactId: string }>(
  subjectId: string,
  candidates: readonly T[],
  decisions: readonly StoredDuplicateDecision[],
  currentFingerprints: Readonly<Record<string, string>>,
): T[] {
  return candidates.filter((candidate) => {
    const decision = decisions.find(
      (d) =>
        (d.leftContactId === subjectId && d.rightContactId === candidate.contactId) ||
        (d.rightContactId === subjectId && d.leftContactId === candidate.contactId),
    );
    if (!decision || decision.decision !== "NOT_DUPLICATE") return true;
    const subjectIsLeft = decision.leftContactId === subjectId;
    const storedSubject = subjectIsLeft ? decision.leftFingerprint : decision.rightFingerprint;
    const storedCandidate = subjectIsLeft ? decision.rightFingerprint : decision.leftFingerprint;
    const unchanged =
      storedSubject === currentFingerprints[subjectId] && storedCandidate === currentFingerprints[candidate.contactId];
    return !unchanged;
  });
}
