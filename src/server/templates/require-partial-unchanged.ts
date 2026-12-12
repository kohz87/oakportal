import { ConflictError } from "@/lib/errors";

// What the page showed when it loaded: the published version and the draft's save time (null when there was no draft).
export interface PartialSeen {
  version: number;
  draftSavedAt: string | null;
}

// Refuses a partial save when someone else published or changed the draft since the page loaded.
// No page token (callers that do not send one) skips the check.
export function requirePartialUnchanged(
  seen: PartialSeen | undefined,
  current: { version: number; draftUpdatedAt: Date | null },
): void {
  if (!seen) return;
  const draftSavedAt = current.draftUpdatedAt?.toISOString() ?? null;
  if (seen.version !== current.version || seen.draftSavedAt !== draftSavedAt) {
    throw new ConflictError("This partial was changed by someone else. Reload it and edit again.");
  }
}
