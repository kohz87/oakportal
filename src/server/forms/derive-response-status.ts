import type { ReviewStatus } from "./responses/review-status";

export type ResponseStatus = "New" | "Sent to intake" | "Reviewed" | "Flagged" | "Needs follow-up" | "Archived";

// The status word shown on a response. A person's review state (Archived, Reviewed, Needs follow-up) wins over flags, and flags win over
// having gone to intake. Reviewed also covers an imported "reviewed", which readReviewState already folds in.
export function deriveResponseStatus(input: { review: ReviewStatus; flagged: boolean; sentToIntake: boolean }): ResponseStatus {
  if (input.review === "archived") return "Archived";
  if (input.review === "reviewed") return "Reviewed";
  if (input.review === "needs_follow_up") return "Needs follow-up";
  if (input.flagged) return "Flagged";
  if (input.sentToIntake) return "Sent to intake";
  return "New";
}
