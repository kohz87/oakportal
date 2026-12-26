import { ADDED_PICK } from "./added-pick-mark";

// The person a pick names ("contact:a"), however they came into the list.
export function pickRecordKey(pick: string): string {
  return pick.startsWith(ADDED_PICK) ? pick.slice(ADDED_PICK.length) : pick;
}
