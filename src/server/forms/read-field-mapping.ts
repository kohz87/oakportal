import { readFieldOptions } from "./field-options";
import type { MappingTarget } from "./mapping-targets";

// The record field a form field is mapped onto, or null when it is not mapped.
export function readFieldMapping(field: { options: unknown }): MappingTarget | null {
  return readFieldOptions(field.options).mapTo;
}
