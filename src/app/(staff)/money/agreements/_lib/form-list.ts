// Every non-blank value submitted under one name (checkbox groups, multi-selects).
export function formList(formData: FormData, name: string): string[] {
  return formData.getAll(name).flatMap((value) => (typeof value === "string" && value.trim() !== "" ? [value.trim()] : []));
}
