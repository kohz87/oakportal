// Picks named fields from a row, for audit before/after snapshots.
export function pickFields(row: object, keys: string[]): Record<string, unknown> {
  const source = row as Record<string, unknown>;
  return Object.fromEntries(keys.map((key) => [key, source[key]]));
}
