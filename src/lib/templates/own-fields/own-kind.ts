import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import type { FieldChoice, FieldType } from "@/lib/templates/fields/field-spec";

// What a field made in the text of a template is, from its question list, or null for any other: the Field types card leaves it as it is.
export function ownKind(placeholders: unknown, key: string): { valueType: FieldType; options: FieldChoice[] } | null {
  const [spec] = readFieldSpecs(placeholders, [key]);
  return spec?.own ? { valueType: spec.type, options: spec.choices } : null;
}
