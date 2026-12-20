import type { ResponseStatusFilter } from "@/server/forms/responses/response-filter";

// The plain words for each status chip of the responses list.
export const RESPONSE_STATUS_WORDS: Record<ResponseStatusFilter, string> = {
  all: "All",
  new: "New",
  needs_follow_up: "Needs follow-up",
  reviewed: "Reviewed",
  archived: "Archived",
  flagged: "Flagged",
  intake: "Sent to intake",
};
