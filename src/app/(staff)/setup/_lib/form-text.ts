// The text of one field from a submitted form, exactly as typed (not trimmed: a password or a note may keep its spaces;
// the zod schema of each Setup form trims what it must). A missing or file field reads as "".
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
