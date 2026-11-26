// A trimmed text value from a submitted form, or "" when the field is missing or not text.
export function textFormField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}
