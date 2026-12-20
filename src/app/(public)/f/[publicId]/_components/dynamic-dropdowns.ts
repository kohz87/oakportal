import { dropIdNumberLink } from "@/server/forms/repeat/drop-id-number-link";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

// The dropdowns whose choices come from a repeating section's entries, with only the keys that name where the choices come from.
// The browser rebuilds their choices as the names are typed; the page draws the same ones on the server. A dropdown whose names are
// asked on another page is left to the server: the browser would find no names here and empty its choices and its saved answer.
export function dynamicDropdowns(fields: readonly PublicFormField[]): { key: string; validation: unknown }[] {
  return fields.flatMap((field) => {
    const rules = field.validation;
    if (field.type !== "DROPDOWN" || !rules?.optionsFromRepeatFieldKey) return [];
    if (!fields.some((other) => other.key === rules.optionsFromRepeatFieldKey)) return [];
    const { optionsFromRepeatFieldKey, optionsFromRepeatFieldIdKey, optionsFromRepeatKindKey, optionsFromRepeatRoleKeys } = dropIdNumberLink(rules, fields) as typeof rules;
    return [{ key: field.key, validation: { optionsFromRepeatFieldKey, optionsFromRepeatFieldIdKey, optionsFromRepeatKindKey, optionsFromRepeatRoleKeys } }];
  });
}
