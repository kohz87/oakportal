import { isPageBoundary } from "@/server/forms/is-page-boundary";
import type { EditableField } from "./editable-field";

export interface FieldSection {
  title: string | null;
  fields: EditableField[];
}

// Splits the questions into sections. A page break starts a new section and gives it its heading; questions before
// the first page break form an untitled section. A repeat-group marker is a row in its section, not a new one.
export function groupFieldsBySection(fields: EditableField[]): FieldSection[] {
  const sections: FieldSection[] = [];
  for (const field of fields) {
    if (isPageBoundary(field)) {
      sections.push({ title: field.label ?? "Next page", fields: [field] });
      continue;
    }
    const last = sections[sections.length - 1];
    if (last) last.fields.push(field);
    else sections.push({ title: null, fields: [field] });
  }
  return sections;
}
