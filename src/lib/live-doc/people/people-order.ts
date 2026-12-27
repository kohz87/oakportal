import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "./person-record-key";

// Everybody of a list by whose record they are (personRecordKey), in its order: whoever is in the document in the order they print, and whoever is switched off, or was never in it, where they stood
// before (state.peopleOrder). Somebody the order does not know yet comes last. The list itself always wins, so an order that was kept can never contradict what prints.
export function peopleOrder(state: LiveState, list: string): string[] {
  const here = [...new Set((state.people[list] ?? []).map((one) => personRecordKey(one.key)))];
  const taken = (state.removedPeople[list] ?? []).map((one) => personRecordKey(one.key));
  const kept = state.peopleOrder && Object.hasOwn(state.peopleOrder, list) ? state.peopleOrder[list]! : [];
  const all = [...new Set([...kept, ...here, ...taken])];
  const queue = [...here];
  return all.map((key) => (here.includes(key) ? queue.shift()! : key));
}
