// The trimmed text of one form field; "" when the field is missing or is not text.
export function readFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
