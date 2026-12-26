import type { TemplatePartialVersion } from "@/generated/prisma/client";
import type { DetailChange } from "@/lib/diff/detail-change";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { sectionStartLabel } from "@/lib/templates/library/section-start-label";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import { changeOf } from "./change-of";
import { questionChanges } from "./question-changes";

// Everything but the wording that differs between two versions of a section of the library.
export function partialChanges(before: TemplatePartialVersion, after: TemplatePartialVersion): DetailChange[] {
  const [was, is] = [before, after].map((row) => readSectionSettings(row.settings, row.category));
  const yes = (value: boolean) => (value ? "Yes" : "No");
  return [
    ...changeOf("Reference name", before.name, after.name),
    ...changeOf("Name", before.displayName, after.displayName),
    ...changeOf("Heading above the wording", before.header, after.header),
    ...changeOf("Description", before.description, after.description),
    ...changeOf("Kind", SECTION_KINDS[kindOfCategory(before.category)].label, SECTION_KINDS[kindOfCategory(after.category)].label),
    ...changeOf("Starts as", sectionStartLabel(was!.use), sectionStartLabel(is!.use)),
    ...changeOf("Numbered", yes(was!.numbered), yes(is!.numbered)),
    ...changeOf("Starts on a new page", yes(was!.pageBreakBefore), yes(is!.pageBreakBefore)),
    ...changeOf("Printed for", was!.repeat && REPEAT_LABELS[was!.repeat], is!.repeat && REPEAT_LABELS[is!.repeat]),
    ...questionChanges(before.placeholders, after.placeholders),
  ];
}
