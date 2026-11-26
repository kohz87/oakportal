// Distinct non-null strings, in first-seen order.
export function uniqueValues(values: (string | null)[]): string[] {
  return [...new Set(values.filter((v): v is string => v !== null))];
}
