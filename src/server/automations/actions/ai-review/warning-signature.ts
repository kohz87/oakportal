import { createHash } from "node:crypto";

// The signature of a review's finding: a hash of its severity, summary, tags and sections, with the keys always in the same order. Null when no follow-up is needed.
// Resolving a warning stores this value; the same finding later keeps the same signature, so it stays resolved.
export function aiWarningSignature(review: { reviewRequired: boolean; severity: string | null; summary: string | null; tags: string[]; sections: unknown[] }): string | null {
  if (!review.reviewRequired) return null;
  const payload = JSON.stringify({ severity: review.severity ?? null, summary: review.summary ?? null, tags: review.tags, sections: review.sections });
  return createHash("sha256").update(payload).digest("hex");
}
