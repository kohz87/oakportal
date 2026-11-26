// Every non-blank value of a multiple-select field.
export function formValues(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .flatMap((value) => (typeof value === "string" && value.trim().length > 0 ? [value.trim()] : []));
}
