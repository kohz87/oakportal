import { setField, type FieldChange } from "@/lib/live-doc/set-field";
import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";

// Brings one person's details up to the record as it is now. What somebody typed over a detail stays, and so does a detail the record lost
// track of.
export function updatePerson(state: LiveState, list: string, person: LivePerson, now: LivePerson, by: Pick<FieldChange, "at" | "byId">): LiveState {
  return Object.entries(person.fields).reduce((next, [key, field]) => {
    const found = Object.hasOwn(now.fields, key) ? now.fields[key]! : field;
    if (field.source === "person" || found.value === field.value) return next;
    return setField(next, { key, person: { list, key: person.key } }, { value: found.value, source: field.source, sourceNote: null, idKey: null, ...by });
  }, state);
}
