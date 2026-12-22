import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personFieldName } from "./person-field-name";

// Changes one value of one person ("director.name"), as typed by somebody. The text holds only the key and the person, so every place that shows
// it follows, for that person only; the text itself does not change. Nothing changes for a person who is not there.
export function setPersonField(state: LiveState, target: { list: string; person: string; key: string }, value: string): LiveState {
  const people = state.people[target.list];
  if (!people?.some((one) => one.key === target.person)) return state;
  const fields = { [personFieldName(target.key)]: { value, source: "person" as const } };
  return { ...state, people: { ...state.people, [target.list]: people.map((one) => (one.key === target.person ? { ...one, fields: { ...one.fields, ...fields } } : one)) } };
}
