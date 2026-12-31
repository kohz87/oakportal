export type ScreeningStatus = "Not run" | "Clear" | "Possible match" | "Match";

export interface ScreeningFacts {
  outcome: "CLEAR" | "POSSIBLE_MATCH";
  decision: "RULED_OUT" | "CONFIRMED" | null;
  /** The day of the check as a sortable text, and when it was recorded, which decides between two of one day. */
  checkedOn: string;
  createdAt: string;
}

// How a contact stands after all their results, in any order. A possible match nobody has decided on outweighs every other result, also a later clear one; else the newest check counts.
export function screeningStatus(results: readonly ScreeningFacts[]): ScreeningStatus {
  if (results.length === 0) return "Not run";
  if (results.some(({ outcome, decision }) => outcome === "POSSIBLE_MATCH" && decision === null)) return "Possible match";
  const keyOf = (one: ScreeningFacts) => one.checkedOn + " " + one.createdAt;
  const newest = results.reduce((best, one) => (keyOf(one) > keyOf(best) ? one : best));
  return newest.decision === "CONFIRMED" ? "Match" : "Clear";
}
