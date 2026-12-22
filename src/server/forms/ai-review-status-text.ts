import type { AiReview } from "./read-ai-review";

export type AiReviewTone = "amber" | "green" | "grey";

// The plain-words status of a response's AI review, shown on its page and in its list.
// "Needs a look" is the stored flag (the list column), so it wins over the review's own fields.
export function aiReviewStatusText(review: AiReview | null, flagged: boolean): { text: string; tone: AiReviewTone } {
  if (flagged) return { text: "Needs a look", tone: "amber" };
  if (review === null) return { text: "No review", tone: "grey" };
  if (review.status === "completed") {
    if (review.reviewRequired) return { text: "Warning resolved", tone: "green" };
    return { text: "No warnings", tone: "grey" };
  }
  const where = review.runKey ? "" : " in the old system";
  if (review.status === "failed") return { text: "Did not finish" + where, tone: "grey" };
  return { text: "Not finished" + where, tone: "grey" };
}
