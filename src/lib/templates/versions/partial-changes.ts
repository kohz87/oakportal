import type { TemplatePartialVersion } from "@/generated/prisma/client";
import type { DetailChange } from "@/lib/diff/detail-change";
import { codeLabel } from "@/lib/labels/code-label";
import { changeOf } from "./change-of";
import { questionChanges } from "./question-changes";

// Everything but the wording that differs between two versions of a standard clause.
export function partialChanges(before: TemplatePartialVersion, after: TemplatePartialVersion): DetailChange[] {
  return [
    ...changeOf("Reference name", before.name, after.name),
    ...changeOf("Display name", before.displayName, after.displayName),
    ...changeOf("Heading in resolutions", before.header, after.header),
    ...changeOf("Description", before.description, after.description),
    ...changeOf("Category", codeLabel(before.category), codeLabel(after.category)),
    ...questionChanges(before.placeholders, after.placeholders),
  ];
}
