import { readOptionsColumn } from "@/server/forms/read-options-column";
import type { MappingTarget } from "./mapping-targets";

// The record field a form field is mapped onto, or null when it is not mapped.
export function readFieldMapping(field: { options: unknown }): MappingTarget | null {
  return readOptionsColumn(field.options).mapTo;
}
