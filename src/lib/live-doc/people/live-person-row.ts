import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";

// A person of a live document as a printed section reads them ({{director.name}}): the way back from toLivePerson.
export function livePersonRow(person: LivePerson, repeat: SectionRepeat): RepeatRow {
  const [name] = REPEAT_ITEM_NAMES[repeat];
  return { key: person.key, values: Object.fromEntries(Object.entries(person.fields).map(([key, field]) => [key.startsWith("item.") ? key : name + "." + key, field.value])) };
}
