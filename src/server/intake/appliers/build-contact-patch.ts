import { readIdNumberValue } from "../read-id-number-value";
import { CONTACT_FIELD_KEYS, CONTACT_KEY_PREFIX, keyWithin } from "./field-keys";
import type { FieldForApply } from "./intake-applier";

// The patch updateContact takes. An ID number is decrypted here, only for an accepted field, and goes to the service once.
export function buildContactPatch(fields: readonly FieldForApply[]): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const field of fields) {
    if (!field.fieldKey.startsWith(CONTACT_KEY_PREFIX)) continue;
    const key = keyWithin(field.fieldKey, CONTACT_KEY_PREFIX);
    if (!CONTACT_FIELD_KEYS.includes(key)) continue;
    patch[key] = key === "idNumber" ? readIdNumberValue(field.incomingValue) : field.incomingValue;
  }
  return patch;
}
