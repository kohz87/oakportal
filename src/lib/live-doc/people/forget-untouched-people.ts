import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { RemovedPerson } from "@/lib/live-doc/live-state-schema";
import { sameJson } from "@/lib/live-doc/same-json";
import { makePersonCopy } from "./make-person-copy";
import { repeatedSections } from "./repeated-sections";

// The document without those of a list who are switched off and about whom nobody answered, typed or changed anything: they left no work that switching them on again could bring back.
export function forgetUntouchedPeople({ doc, state }: LiveDocument, list: string): LiveDocument {
  const patterns = repeatedSections(state, list);
  const isTouched = ({ parked, ...person }: RemovedPerson) =>
    person.other !== undefined ||
    Object.entries(person.fields).some(([key, field]) => field.source === "person" || (key.startsWith("item.") && field.value.trim() !== "")) ||
    Object.values(parked).some((copy) => !patterns.some((pattern) => sameJson(makePersonCopy(pattern, person), copy)));
  const off = state.removedPeople[list] ?? [];
  const kept = off.filter(isTouched);
  return kept.length === off.length ? { doc, state } : { doc, state: { ...state, removedPeople: { ...state.removedPeople, [list]: kept } } };
}
