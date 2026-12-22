import type { FormField } from "@/generated/prisma/client";
import { readInputType } from "@/lib/forms/input-type";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";

const HEADING_TYPES = ["info_heading_1", "info_heading_2", "info_heading_3"];

// The keys of the headings (text blocks marked heading 1, 2 or 3) with nothing under them that the PDF would print. A heading's
// "under" runs to the next heading of the same or a higher level, or a page break (so a main heading covers its sub-headings); a repeat marker and a block divider print nothing, so they are passed over. Every
// field under it must be empty by isEmpty (the caller says what prints: a hidden question, a block not marked to show, a repeating
// section with no entries). A heading with no question under it (only text or HTML blocks and hidden fields, or nothing) never had
// questions, so it is not in the set and stays. Anything inside a repeating section counts as a question.
export function headingsWithNothingUnder(fields: readonly FormField[], isEmpty: (field: FormField) => boolean): Set<string> {
  const empty = new Set<string>();
  // 1, 2 or 3 for a heading block, 0 for anything else.
  const levelOf = (field: FormField): number => (field.type === "PARAGRAPH" ? HEADING_TYPES.indexOf(readInputType(field.inputType) ?? "") + 1 : 0);
  const inSection = new Set(readRepeatSections(fields).flatMap((section) => section.fields.map((member) => member.key)));
  const isQuestion = (field: FormField): boolean => inSection.has(field.key) || (field.type !== "HIDDEN" && isAnswerable(field.type));
  for (let index = 0; index < fields.length; index++) {
    const heading = fields[index]!;
    const level = levelOf(heading);
    if (level === 0) continue;
    let questions = 0;
    let allEmpty = true;
    for (let cursor = index + 1; cursor < fields.length; cursor++) {
      const next = fields[cursor]!;
      const nextLevel = levelOf(next);
      if (isPageBoundary(next) || (nextLevel > 0 && nextLevel <= level)) break;
      // A lower heading's title alone is not content (what is under it counts); one with text of its own is.
      if (next.type === "PAGE_BREAK" || (nextLevel > 0 && !next.subtext?.trim())) continue;
      if (isQuestion(next)) questions += 1;
      if (!isEmpty(next)) {
        allEmpty = false;
        break;
      }
    }
    if (questions > 0 && allEmpty) empty.add(heading.key);
  }
  return empty;
}
