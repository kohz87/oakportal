import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import type { PublicFormField } from "./public-form-view";

export type PublicItem = { kind: "field"; field: PublicFormField } | { kind: "section"; section: RepeatSection<PublicFormField> };

// The rows of the public page in order: a closed or unclosed repeating section is one item, every other question is its own.
// A repeat end marker with no start before it is dropped (it has nothing to repeat).
export function groupPublicFields(fields: readonly PublicFormField[]): PublicItem[] {
  const byStart = new Map(readRepeatSections(fields).map((section) => [section.startIndex, section]));
  const items: PublicItem[] = [];
  let index = 0;
  while (index < fields.length) {
    const section = byStart.get(index);
    if (section) {
      items.push({ kind: "section", section });
      index = section.endIndex;
      continue;
    }
    const field = fields[index]!;
    if (!(field.type === "PAGE_BREAK" && field.inputType === "repeat_end")) items.push({ kind: "field", field });
    index++;
  }
  return items;
}
