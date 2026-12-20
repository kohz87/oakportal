// Builds the flat control/error key for one question inside a 0-based repeating entry.
export function entryFieldKey(key: string, entry: number): string {
  return key + "#" + entry;
}
