import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";

// Whether a field about one entry of a list ({{director.name}}) is a detail Oakportal has not. Word fills it with nothing. A question answered for each person ("item.") is none.
export function isUnknownPersonField(kind: SectionRepeat, key: string): boolean {
  const head = key.split(".")[0] ?? key;
  return head !== "item" && REPEAT_ITEM_NAMES[kind].includes(head) && !PERSON_FIELDS[kind].some((field) => field.key === key);
}
