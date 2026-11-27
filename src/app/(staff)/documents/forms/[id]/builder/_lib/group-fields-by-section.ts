import type { EditableField } from "../_components/FieldGeneralForm";

export interface FieldSection {
  title: string | null;
  fields: EditableField[];
}

// Splits the questions into sections. A page break starts a new section and gives it its heading; questions before
// the first page break form an untitled section.
export function groupFieldsBySection(fields: EditableField[]): FieldSection[] {
  const sections: FieldSection[] = [];
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      sections.push({ title: field.label ?? "Next page", fields: [field] });
      continue;
    }
    const last = sections[sections.length - 1];
    if (last) last.fields.push(field);
    else sections.push({ title: null, fields: [field] });
  }
  return sections;
}
