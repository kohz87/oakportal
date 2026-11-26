import { readFormText } from "./read-form-text";

// A trimmed text field, or null when it is blank.
export function readOptionalFormText(formData: FormData, key: string): string | null {
  const value = readFormText(formData, key);
  return value === "" ? null : value;
}
