import { dropIdNumberLink } from "@/server/forms/repeat/drop-id-number-link";
import { repeatDropdownOptions } from "@/server/forms/repeat/repeat-dropdown-options";
import type { PublicFormField } from "./public-form-view";

// A dropdown whose choices come from a repeating section gets the names typed so far as its options (the same choices the
// server accepts on submit). Any other question is returned as it is.
export function withDynamicOptions(fields: readonly PublicFormField[], answers: Record<string, unknown>): PublicFormField[] {
  return fields.map((field) => {
    if (field.type !== "DROPDOWN" || !field.validation?.optionsFromRepeatFieldKey) return field;
    const options = repeatDropdownOptions(dropIdNumberLink(field.validation, fields), answers);
    if (options === null) return field;
    // Only the wording and the value reach the page; the rest of an option's settings stay empty.
    return { ...field, options: options.map((option) => ({ ...option, tooltip: null, detailHtml: null, other: null, defaultSelected: false, requiredSelected: false, condition: null, childMode: "multiple" as const, children: [] })) };
  });
}
