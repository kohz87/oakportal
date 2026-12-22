import { PERSON_ID_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "./live-state-schema";

export type OwnId = { attrs: FieldAttrs; value: string; idKey: string | null };

// The ID number fields of a live document whose value does not stand for a record: every question for one, and each number typed over that of
// a listed person, also of one taken out of the document. idKey is null while the number is still as typed.
export function listOwnIds(state: LiveState): OwnId[] {
  const isId = (key: string) => (PERSON_ID_NAMES as readonly string[]).includes(key.split(".").at(-1)!);
  const asked = state.fieldOrder.filter(isId).map((key) => ({ attrs: { key, person: null }, value: state.fields[key]!.value, idKey: state.fields[key]!.idKey }));
  const listed = [state.people, state.removedPeople].flatMap((lists) => Object.entries(lists)).flatMap(([list, people]) =>
    people.flatMap((person) =>
      Object.entries(person.fields).flatMap(([key, field]) => (isId(key) && field.source === "person" ? [{ attrs: { key, person: { list, key: person.key } }, value: field.value, idKey: field.idKey ?? null }] : [])),
    ),
  );
  return [...asked, ...listed];
}
