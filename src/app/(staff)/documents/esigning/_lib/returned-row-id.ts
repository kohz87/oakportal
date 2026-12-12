// The envelope id from a "#row-<id>" address hash, so the list can focus the row that was opened. Null for any other hash.
export function returnedRowId(hash: string): string | null {
  const match = /^#row-([A-Za-z0-9_-]{1,64})$/.exec(hash);
  return match?.[1] ?? null;
}
