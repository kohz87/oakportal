import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import { personFieldKey } from "./person-field-key";

// A person of a live document as a printed section reads them ({{director.name}}): the way back from toLivePerson.
export function livePersonRow(person: LivePerson, list: string): RepeatRow {
  return { key: person.key, values: Object.fromEntries(Object.entries(person.fields).map(([name, field]) => [personFieldKey(list, name), field.value])) };
}
