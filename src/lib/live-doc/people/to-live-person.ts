import type { LivePerson, LiveSource } from "@/lib/live-doc/live-state-schema";
import type { RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";
import { personFieldName } from "./person-field-name";

// A chosen person as the live document keeps them. source is where their record comes from; answers about them were typed. ID numbers are the
// masked ones of the list, never the full number.
export function toLivePerson(person: RepeatPerson, source: LiveSource): LivePerson {
  return {
    key: person.key,
    idKey: person.idKey ?? null,
    fields: Object.fromEntries(Object.entries(person.values).map(([key, value]) => [personFieldName(key), { value, source: key.startsWith("item.") ? "person" : source }])),
  };
}
