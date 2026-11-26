export interface ArchivedDocFacts {
  archivedFrom: unknown;
  finalizedAt: Date | null;
  unfinalizedAt: Date | null;
  signedAt: Date | null;
}

// The status an archived document had. The note written at archive time wins. Without a note (a migrated row) it is
// worked out from the dates: signed or finalised after the last unlock means FINALIZED, otherwise DRAFT. Returns null
// when the dates contradict each other (signed, then unlocked), so the caller can refuse.
export function statusBeforeArchive(doc: ArchivedDocFacts): "DRAFT" | "FINALIZED" | null {
  if (doc.archivedFrom === "FINALIZED" || doc.archivedFrom === "DRAFT") return doc.archivedFrom;
  const { finalizedAt, unfinalizedAt, signedAt } = doc;
  if (signedAt) {
    if (unfinalizedAt && unfinalizedAt.getTime() > signedAt.getTime()) return null;
    return "FINALIZED";
  }
  if (finalizedAt && (!unfinalizedAt || finalizedAt.getTime() > unfinalizedAt.getTime())) return "FINALIZED";
  return "DRAFT";
}
