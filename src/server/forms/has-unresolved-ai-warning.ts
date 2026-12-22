import type { AiReview } from "./read-ai-review";

// The one definition of "a response still has an AI warning to look at". Used by the review writer (for the list column) and must agree with
// resolveAiWarning. It follows Oakcloud's rule: a completed review that needs follow-up, and either has no signature or was not resolved at this signature.
export function hasUnresolvedAiWarning(review: Pick<AiReview, "status" | "reviewRequired" | "warningSignature" | "resolvedWarningSignature"> | null): boolean {
  if (!review || review.status !== "completed" || !review.reviewRequired) return false;
  if (!review.warningSignature) return true;
  return review.resolvedWarningSignature !== review.warningSignature;
}
