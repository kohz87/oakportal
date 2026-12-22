import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";

// A typed value as it prints, exactly as the batch would print it.
export function printFieldValue(spec: FieldSpec, typed: string): string {
  return formatFieldValues({ [spec.key]: typed }, [spec]).values[spec.key] ?? "";
}
