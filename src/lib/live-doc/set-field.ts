import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveField, LiveState } from "./live-state-schema";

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
  const list = Object.hasOwn(state.people, person.list) ? state.people[person.list]! : [];
  if (!list.some((one) => one.key === person.key && Object.hasOwn(one.fields, key))) return state;
  const next = list.map((one) => (one.key === person.key ? { ...one, fields: { ...one.fields, [key]: { value, source: change.source, ...(change.idKey ? { idKey: change.idKey } : {}) } } } : one));
  return { ...state, people: { ...state.people, [person.list]: next } };
}
