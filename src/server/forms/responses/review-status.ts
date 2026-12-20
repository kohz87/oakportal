// The review states a staff person sets on a response. The stored words are Oakcloud's (responseReviewStatus); "new" means no stored word.
export const REVIEW_STATUSES = ["new", "reviewed", "needs_follow_up", "archived"] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  new: "New",
  reviewed: "Reviewed",
  needs_follow_up: "Needs follow-up",
  archived: "Archived",
};
