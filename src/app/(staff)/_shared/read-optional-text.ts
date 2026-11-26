import { readFormText } from "./read-form-text";

// The trimmed text of an optional field, or null when it is blank.
export function readOptionalText(formData: FormData, key: string): string | null {
  const text = readFormText(formData, key);
  return text === "" ? null : text;
}
