import { pickRecordKey } from "@/lib/templates/party/pick-record-key";

// The picks of one list with a person put in, or taken out when they were there. A single picker replaces its pick. current is the list shown (it may be the default), so the
// first change starts from what the user sees.
export function togglePick(current: readonly string[], pick: string, single: boolean): string[] {
  const others = current.filter((one) => pickRecordKey(one) !== pickRecordKey(pick));
  return others.length < current.length ? others : single ? [pick] : [...current, pick];
}
