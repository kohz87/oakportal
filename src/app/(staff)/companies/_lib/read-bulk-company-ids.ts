// The company ids ticked in the list, from the repeated "ids" form field. Blank values are dropped.
export function readBulkCompanyIds(formData: FormData): string[] {
  return formData
    .getAll("ids")
    .map((value) => String(value).trim())
    .filter((value) => value !== "");
}
