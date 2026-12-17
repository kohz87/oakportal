import type { FieldType } from "./field-spec";

const FIELD_TYPES: readonly string[] = ["text", "textarea", "date", "time", "number", "currency", "boolean", "choice"];

// The field type a stored value names, or null when it names none.
export function asFieldType(value: unknown): FieldType | null {
  return typeof value === "string" && FIELD_TYPES.includes(value) ? (value as FieldType) : null;
}
