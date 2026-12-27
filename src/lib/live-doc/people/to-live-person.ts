import { isMaskedId } from "@/lib/templates/is-masked-id";
import { isIdName } from "@/lib/live-doc/is-id-name";
import type { LivePerson, LiveSource } from "@/lib/live-doc/live-state-schema";
import type { RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";
import { personFieldName } from "./person-field-name";

// A chosen person as the live document keeps them. source is where their details come from: the company's record, or the contacts for somebody
// it does not list, which is how a later reading knows who has left. Answers about them were typed. ID numbers are the masked ones of the
// list; a number that is shown whole (a company's UEN) stands for no other, so it has no idKey.
export function toLivePerson(person: RepeatPerson, source: LiveSource = person.typed ? "person" : person.fromContacts ? "contact" : "company"): LivePerson {
  const fields = Object.entries(person.values).map(([key, value]) => [personFieldName(key), { value, source: key.startsWith("item.") ? ("person" as const) : source }] as const);
  const open = fields.some(([name, { value }]) => isIdName(name) && value !== "" && !isMaskedId(value));
  return { key: person.key, idKey: open ? null : (person.idKey ?? null), fields: Object.fromEntries(fields) };
}
