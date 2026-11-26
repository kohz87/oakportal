// Comparison key for addresses: lower case, punctuation and spacing collapsed.
export function normalizeAddress(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9#]+/g, " ").trim();
}
