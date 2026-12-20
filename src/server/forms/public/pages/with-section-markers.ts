import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { PublicFormField } from "../public-form-view";

// A page's questions in form order, with the start and end markers of every repeating section that has a question on the page.
// Without its markers a section's questions would be read as plain questions and its entries lost.
export function withSectionMarkers(fields: readonly PublicFormField[], listed: ReadonlySet<string>): PublicFormField[] {
  const markers = new Set<PublicFormField>();
  for (const section of readRepeatSections(fields)) {
    if (!section.fields.some((member) => listed.has(member.key))) continue;
    markers.add(section.start);
    if (section.end) markers.add(section.end);
  }
  return fields.filter((field) => listed.has(field.key) || markers.has(field));
}
