import type { FieldForApply } from "./intake-applier";

// The text of one accepted field, trimmed, or null when the field was not accepted or is empty. A rejected field is simply
// absent from the accepted list, so it never falls back to anything else.
export function readAcceptedText(fields: readonly FieldForApply[], fieldKey: string): string | null {
  const value = fields.find((field) => field.fieldKey === fieldKey)?.incomingValue;
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text === "" ? null : text;
}
