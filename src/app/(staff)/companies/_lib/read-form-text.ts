// A trimmed text field; a missing or non-text field reads as an empty string.
export function readFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
