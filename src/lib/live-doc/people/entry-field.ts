import type { FieldAttrs, SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { personFieldName } from "./person-field-name";

// The field {{director.name}} is in one person's copy of a section: theirs. Null for a field that is not about the entry of the list.
export function entryField(key: string, repeat: SectionRepeat, person: { list: string; key: string }): FieldAttrs | null {
  return REPEAT_ITEM_NAMES[repeat].includes(key.split(".")[0]!) ? { key: personFieldName(key), person } : null;
}
