import { idNumberFields, type IdNumberFields } from "../transform/id-number-fields";
import type { FieldRule } from "../engine/types";

// The four stored ID-number columns, all derived from one plain Oakcloud column.
export function idNumberRules(from: string): FieldRule[] {
  const pick = (key: keyof IdNumberFields): FieldRule["transform"] => (value) => idNumberFields(value)[key];
  return [
    { to: "idNumberEncrypted", from, transform: pick("idNumberEncrypted") },
    { to: "idNumberPrefix", from, transform: pick("idNumberPrefix") },
    { to: "idNumberLast4", from, transform: pick("idNumberLast4") },
    { to: "idNumberHash", from, transform: pick("idNumberHash") },
  ];
}
