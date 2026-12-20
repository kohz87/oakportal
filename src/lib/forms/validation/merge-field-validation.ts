// Applies a patch to a stored FormField.validation value and changes only the patched keys. A value may be a string, number,
// boolean, array or object (it is copied); null removes the key; undefined leaves it. Every other stored key, known or not,
// stays exactly as stored. Neither argument is changed; a stored value that is not a record counts as empty.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

export function mergeFieldValidation(stored: unknown, patch: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = structuredClone(asJsonRecord(stored));
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) delete next[key];
    else next[key] = structuredClone(value);
  }
  return next;
}
