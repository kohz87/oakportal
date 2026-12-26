import { addedPick } from "./added-pick";
import { pickRecordKey } from "./pick-record-key";

// The pick to keep for a person who stands in a list now: the one they had, an ordinary one for somebody the list offers, else one added by hand.
export function pickFor(key: string, before: readonly string[], offered: ReadonlySet<string>): string {
  return before.find((pick) => pickRecordKey(pick) === key) ?? (offered.has(key) ? key : addedPick(key));
}
