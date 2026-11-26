import { CONTACT_FIELD_KEYS, CONTACT_KEY_PREFIX, keyWithin } from "./field-keys";
import type { FieldForApply } from "./intake-applier";

// The patch updateContact takes for the accepted contact fields. The ID number is not here; its own applier writes it.
export function buildContactPatch(fields: readonly FieldForApply[]): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const field of fields) {
    if (!field.fieldKey.startsWith(CONTACT_KEY_PREFIX)) continue;
    const key = keyWithin(field.fieldKey, CONTACT_KEY_PREFIX);
    if (!CONTACT_FIELD_KEYS.includes(key)) continue;
    patch[key] = field.incomingValue;
  }
  return patch;
}
