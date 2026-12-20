import { formatDateTime } from "@/lib/time/format-date-time";
import type { ReviewState } from "@/server/forms/responses/read-review-state";

// Who set the review state and when, as one line. A state set in Oakportal has a time (and a name when it is known); a state that came
// from Oakcloud has no stamp, so it says so. New has nothing to say.
export function reviewSetText(state: ReviewState, byName: string | null): string | null {
  if (state.status === "new") return null;
  if (state.at === null) return "Set in Oakcloud";
  const when = new Date(state.at);
  const time = Number.isNaN(when.getTime()) ? "" : formatDateTime(when);
  if (time === "") return byName ? "Set by " + byName : "Set in Oakcloud";
  return byName ? "Set by " + byName + " · " + time : "Set " + time;
}
