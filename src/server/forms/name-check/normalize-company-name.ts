// The name as typed, with the ends trimmed and runs of spaces made one space. Used for the search and for the stored name.
export function normalizeCompanyName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}
