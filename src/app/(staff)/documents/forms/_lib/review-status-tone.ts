import type { PillTone } from "@/components/ui";
import type { ReviewStatus } from "@/server/forms/responses/review-status";

// Pill tone for a review state: New blue, Reviewed green, Needs follow-up amber, Archived grey.
export function reviewStatusTone(status: ReviewStatus): PillTone {
  if (status === "reviewed") return "green";
  if (status === "needs_follow_up") return "amber";
  if (status === "archived") return "grey";
  return "blue";
}
