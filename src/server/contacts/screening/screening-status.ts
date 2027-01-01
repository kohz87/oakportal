import { standingResult } from "./standing-result";

export type ScreeningStatus = "Not run" | "Clear" | "Possible match" | "Match";

export interface ScreeningFacts {
  outcome: "CLEAR" | "POSSIBLE_MATCH";
  decision: "RULED_OUT" | "CONFIRMED" | null;
  /** The day of the check as a sortable text, and when it was recorded, which decides between two of one day. */
  checkedOn: string;
  createdAt: string;
}

// How a contact stands after all their results, in any order (standingResult).
export function screeningStatus(results: readonly ScreeningFacts[]): ScreeningStatus {
  const one = standingResult(results);
  if (!one) return "Not run";
  if (one.outcome === "POSSIBLE_MATCH" && one.decision === null) return "Possible match";
  return one.decision === "CONFIRMED" ? "Match" : "Clear";
}
