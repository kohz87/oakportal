import { readFormText } from "../../_shared/read-form-text";

// The first financial year end year the person typed, when it differs from the year the form started with. Blank, the same
// as the start, or not typed at all gives undefined (nothing to write). Anything else that is not four digits is returned as
// the typed text, so the schema refuses it beside the field.
export function readFirstFyeYear(formData: FormData): number | string | undefined {
  const typed = readFormText(formData, "firstFyeYear");
  const original = readFormText(formData, "firstFyeYearOriginal");
  if (typed === "" || typed === original) return undefined;
  if (!/^\d{4}$/.test(typed)) return typed;
  return Number(typed);
}
