import type { ScreeningFacts } from "./screening-status";

// The result that counts among all of one contact or company. A possible match nobody has decided on outweighs every other result, also a later clear one; else the newest check counts.
export function standingResult<T extends ScreeningFacts>(results: readonly T[]): T | null {
  const keyOf = (one: T) => one.checkedOn + " " + one.createdAt;
  const newestOf = (some: readonly T[]) => some.reduce<T | null>((best, one) => (best && keyOf(best) >= keyOf(one) ? best : one), null);
  return newestOf(results.filter(({ outcome, decision }) => outcome === "POSSIBLE_MATCH" && decision === null)) ?? newestOf(results);
}
