import type { SectionField } from "./repeat-types";

export function labelOf(field: SectionField): string {
  return field.label?.trim() ? field.label : field.key;
}
