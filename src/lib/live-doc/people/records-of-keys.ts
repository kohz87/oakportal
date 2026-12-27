import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "./person-record-key";
import { readFrom } from "./read-from";

// The posts and holdings a document read its people from where their key names another record, by that key: what a key from before may stand for besides its own record (loadKeysInDoubt says whether that is somebody else).
export function recordsOfKeys(state: Pick<LiveState, "people">): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const person of Object.values(state.people).flat()) {
    const own = readFrom(person);
    const key = personRecordKey(person.key);
    if (own !== null && own !== key) found.set(key, [...new Set([...(found.get(key) ?? []), own])]);
  }
  return found;
}
