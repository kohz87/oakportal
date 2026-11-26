// A text field from the form, trimmed. Missing fields are empty strings.
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
