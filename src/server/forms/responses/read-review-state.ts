import { type ReviewStatus } from "./review-status";

export interface ReviewState {
  status: ReviewStatus;
  /** When the state was last set in Oakportal, or null (New, or an imported state with no stamp). */
  at: string | null;
  /** Who set it last, or null. */
  byId: string | null;
}

// The stored words that name a state directly. "new" and unknown words are not here: they fall through to the reviewedAt rule.
const STORED_WORDS: readonly ReviewStatus[] = ["reviewed", "needs_follow_up", "archived"];

// The review state of a response, read from its metadata. Never throws and never rewrites the stored value.
export function readReviewState(metadata: unknown): ReviewState {
  const record: Record<string, unknown> =
    metadata !== null && typeof metadata === "object" && !Array.isArray(metadata) ? (metadata as Record<string, unknown>) : {};
  const word = record.responseReviewStatus;
  const reviewedAt = record.reviewedAt;
  let status: ReviewStatus = "new";
  if (typeof word === "string" && (STORED_WORDS as readonly string[]).includes(word)) status = word as ReviewStatus;
  else if (typeof reviewedAt === "string" && reviewedAt !== "") status = "reviewed";
  if (status === "new") return { status, at: null, byId: null };
  return {
    status,
    at: typeof reviewedAt === "string" && reviewedAt !== "" ? reviewedAt : null,
    byId: typeof record.reviewedById === "string" ? record.reviewedById : null,
  };
}
