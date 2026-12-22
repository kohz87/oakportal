import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveField, LivePerson, LiveState } from "./live-state-schema";

export type FieldChange = Pick<LiveField, "value" | "source" | "sourceNote" | "idKey" | "at" | "byId">;

// Gives one field a new value, everywhere it stands. Only the values change: the text holds nothing but the key, so it needs no change. A
// value of spaces is a blank. A field the document does not have changes nothing.
export function setField(state: LiveState, { key, person }: FieldAttrs, change: FieldChange): LiveState {
  const value = change.value.trim() === "" ? "" : change.value;
  if (!person) {
    if (!Object.hasOwn(state.fields, key)) return state;
    const { source, sourceNote, idKey, at, byId } = change;
    return { ...state, fields: { ...state.fields, [key]: { ...state.fields[key]!, value, source, sourceNote, idKey, at, byId } } };
  }
  const field = { value, source: change.source, ...(change.idKey ? { idKey: change.idKey } : {}) };
  // A person stands in one of the two: the list, or those taken out of it.
  const changed = <T extends LivePerson>(lists: Record<string, T[]>): Record<string, T[]> | null => {
    const list = Object.hasOwn(lists, person.list) ? lists[person.list]! : [];
    if (!list.some((one) => one.key === person.key && Object.hasOwn(one.fields, key))) return null;
    return { ...lists, [person.list]: list.map((one) => (one.key === person.key ? { ...one, fields: { ...one.fields, [key]: field } } : one)) };
  };
  const people = changed(state.people);
  if (people) return { ...state, people };
  const removedPeople = changed(state.removedPeople);
  return removedPeople ? { ...state, removedPeople } : state;
}
