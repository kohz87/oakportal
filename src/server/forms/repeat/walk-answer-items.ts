import type { FormField } from "@/generated/prisma/client";
import { buildRepeatEntries, type RepeatEntries } from "./build-repeat-entries";
import { readRepeatSections } from "./read-repeat-sections";

export type AnswerWalkItem = { kind: "field"; field: FormField } | { kind: "repeat"; data: RepeatEntries; asks: boolean };

// The questions of a form in order for a staff view: each repeating section becomes one item (its entries, as cards) in place of
// its markers and questions; every other row stays as it is (page breaks too, so the caller can start a page).
export function walkAnswerItems(fields: readonly FormField[], answers: Record<string, unknown>): AnswerWalkItem[] {
  const byStart = new Map(readRepeatSections(fields).map((section) => [section.startIndex, section]));
  const items: AnswerWalkItem[] = [];
  let index = 0;
  while (index < fields.length) {
    const section = byStart.get(index);
    if (section) {
      items.push({ kind: "repeat", data: buildRepeatEntries(section, fields, answers), asks: section.fields.length > 0 });
      index = section.endIndex;
      continue;
    }
    items.push({ kind: "field", field: fields[index]! });
    index += 1;
  }
  return items;
}
