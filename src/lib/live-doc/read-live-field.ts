import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { mayBeEmpty } from "@/lib/templates/empty-details/may-be-empty";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { isIdName } from "./is-id-name";
import type { LiveSource, LiveState } from "./live-state-schema";
import { listRepeat } from "./people/list-repeat";
import { personFieldKey } from "./people/person-field-key";
import { personFieldName } from "./people/person-field-name";
import { personFieldLabel } from "./person-field-label";

export type LiveFieldReading = {
  value: string;
  label: string;
  source: LiveSource;
  // Whose ID number this is, when the value is a masked one.
  idKey: string | null;
  // The name of the listed person it belongs to.
  personName: string | null;
  // Set for a question that is not needed, for a detail its agreement may not hold about a signer or representative, and for one that is empty in a document whose empty details print nothing: blank, it prints nothing (is-blank-field.ts).
  mayBeBlank?: true;
};

// What a field in the text stands for now, or null when the document has no such field. Somebody taken out of the document still has their
// values: a piece of their text may have been copied elsewhere.
export function readLiveField(state: LiveState, { key, person }: FieldAttrs): LiveFieldReading | null {
  if (!person) {
    if (!Object.hasOwn(state.fields, key)) return null;
    const { value, label, source, idKey, optional } = state.fields[key]!;
    return { value, label, source, idKey: value === "" ? null : idKey, personName: null, ...(optional ? { mayBeBlank: optional } : {}) };
  }
  const found = [state.people, state.removedPeople].flatMap((lists) => (Object.hasOwn(lists, person.list) ? lists[person.list]! : [])).find((one) => one.key === person.key);
  if (!found || !Object.hasOwn(found.fields, key)) return null;
  const { value, source, idKey: typedKey } = found.fields[key]!;
  const isId = isIdName(key) && source !== "person" && value !== "";
  const name = Object.hasOwn(found.fields, "name") ? found.fields.name!.value : "";
  const repeat = listRepeat(person.list);
  const fullName = personFieldKey(person.list, key);
  const isHidden = state.emptyDetails !== undefined && repeat !== null && value.trim() === "" && mayBeEmpty(fullName, (other) => found.fields[personFieldName(other)]?.value ?? "");
  const made = state.itemFields && Object.hasOwn(state.itemFields, key) ? state.itemFields[key] : undefined;
  const mayBeBlank = made?.optional || isHidden || (isAgreementRepeat(repeat) && PERSON_FIELDS[repeat].some((one) => one.key === fullName));
  return { value, label: personFieldLabel(person.list, key, state.itemFields), source, idKey: value === "" ? null : (typedKey ?? (isId ? found.idKey : null)), personName: name || null, ...(mayBeBlank ? { mayBeBlank } : {}) };
}
