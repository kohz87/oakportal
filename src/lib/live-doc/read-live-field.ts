import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { PERSON_ID_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import type { LiveSource, LiveState } from "./live-state-schema";
import { personFieldLabel } from "./person-field-label";

export type LiveFieldReading = {
  value: string;
  label: string;
  source: LiveSource;
  // Whose ID number this is, when the value is a masked one.
  idKey: string | null;
  // The name of the listed person it belongs to.
  personName: string | null;
};

// What a field in the text stands for now, or null when the document has no such field. Somebody taken out of the document still has their
// values: a piece of their text may have been copied elsewhere.
export function readLiveField(state: LiveState, { key, person }: FieldAttrs): LiveFieldReading | null {
  if (!person) {
    if (!Object.hasOwn(state.fields, key)) return null;
    const { value, label, source, idKey } = state.fields[key]!;
    return { value, label, source, idKey: value === "" ? null : idKey, personName: null };
  }
  const found = [state.people, state.removedPeople].flatMap((lists) => (Object.hasOwn(lists, person.list) ? lists[person.list]! : [])).find((one) => one.key === person.key);
  if (!found || !Object.hasOwn(found.fields, key)) return null;
  const { value, source, idKey: typedKey } = found.fields[key]!;
  const isId = (PERSON_ID_NAMES as readonly string[]).includes(key) && source !== "person" && value !== "";
  const name = Object.hasOwn(found.fields, "name") ? found.fields.name!.value : "";
  return { value, label: personFieldLabel(person.list, key), source, idKey: value === "" ? null : (typedKey ?? (isId ? found.idKey : null)), personName: name || null };
}
