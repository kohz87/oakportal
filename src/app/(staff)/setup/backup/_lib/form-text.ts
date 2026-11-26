// The text of one field from a submitted form. A missing or file field reads as "".
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
