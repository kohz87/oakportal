import { COMPANY_KEY_PREFIX, COMPANY_PROFILE_KEYS, keyWithin } from "./field-keys";
import type { FieldForApply } from "./intake-applier";

// The patch updateCompany takes: "company.entityType" becomes entityType. Values are passed as stored (ISO dates, enum names).
export function buildCompanyProfilePatch(fields: readonly FieldForApply[]): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const field of fields) {
    const key = keyWithin(field.fieldKey, COMPANY_KEY_PREFIX);
    if (!field.fieldKey.startsWith(COMPANY_KEY_PREFIX) || !COMPANY_PROFILE_KEYS.includes(key)) continue;
    patch[key] = field.incomingValue;
  }
  return patch;
}
