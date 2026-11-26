import type { PublicFormField } from "./public-form-view";

// The answers a page may show: everything except ID numbers, which are never sent back to the browser.
export function omitIdNumberAnswers(
  fields: readonly PublicFormField[],
  answers: Record<string, unknown>,
): Record<string, unknown> {
  const shown: Record<string, unknown> = { ...answers };
  for (const field of fields) {
    if (field.isIdNumber) delete shown[field.key];
  }
  return shown;
}
