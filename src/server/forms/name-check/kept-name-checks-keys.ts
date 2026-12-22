import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";

// The draft metadata keys for the company name checks a person has seen: the name checked for each question (its
// normalised text) and the result shown for it. Staff never read these; a submit copies nothing from them.
export const NAME_CHECKS_SEEN_KEY = "nameChecksSeen";
export const NAME_CHECKS_RESULTS_KEY = "nameChecksResults";

export interface KeptNameChecks {
  /** The normalised name that was checked (or shown as not checkable), by question key. */
  seen: Record<string, string>;
  /** The result for each question key, as last checked. */
  results: Record<string, NameCheckResultValue>;
}
