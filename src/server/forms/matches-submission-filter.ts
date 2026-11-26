import type { ResponseStatus } from "./derive-response-status";
import type { SubmissionFilter } from "./list-submissions";

// Whether a response row belongs under the chosen filter tab.
export function matchesSubmissionFilter(status: ResponseStatus, flagged: boolean, filter: SubmissionFilter): boolean {
  if (filter === "all") return true;
  if (filter === "flagged") return flagged;
  if (filter === "reviewed") return status === "Reviewed";
  if (filter === "intake") return status === "Sent to intake";
  return status === "New";
}
