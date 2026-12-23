import { FIELD_DATE_PATTERNS, type FieldDatePattern } from "./date-patterns";

// Whether a stored value is a date pattern of the list.
export function isFieldDatePattern(value: unknown): value is FieldDatePattern {
  return (FIELD_DATE_PATTERNS as readonly unknown[]).includes(value);
}
