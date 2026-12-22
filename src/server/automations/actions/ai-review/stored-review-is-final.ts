import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

// True when the response already holds a completed review made by this same step run. Then the AI is not called again. A stored failed
// review is not final: a staff Retry of the step calls the AI again.
export function storedReviewIsFinal(metadata: unknown, runKey: string): boolean {
  const review = asJsonRecord(asJsonRecord(metadata).aiReview);
  return review.runKey === runKey && review.status === "completed";
}
