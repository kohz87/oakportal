// The trimmed text of one form field, or an empty string when it is missing or not text.
export function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
