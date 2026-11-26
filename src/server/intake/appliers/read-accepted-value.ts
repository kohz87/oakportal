import type { FieldForApply } from "./intake-applier";

// The value of one accepted field, or undefined when the field was not accepted (rejected fields are never in the list).
export function readAcceptedValue(fields: readonly FieldForApply[], fieldKey: string): unknown {
  return fields.find((field) => field.fieldKey === fieldKey)?.incomingValue;
}
