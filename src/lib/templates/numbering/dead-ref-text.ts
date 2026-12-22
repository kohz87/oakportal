import { sectionLabel } from "@/lib/templates/sections/section-label";

// What stands in the text where a reference points to a section this document does not have. title is null when the section was deleted.
// find-dead-refs.ts finds these words again.
export function deadRefText(title: string | null): string {
  return title === null ? "[deleted section]" : "[section not used: " + sectionLabel(title) + "]";
}
