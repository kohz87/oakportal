import { FIELD_TYPES, type FieldType } from "./field-spec";

// The field type a stored value names, or null when it names none.
export function asFieldType(value: unknown): FieldType | null {
  return FIELD_TYPES.find((type) => type === value) ?? null;
}
