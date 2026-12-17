// The key a template definition is for. Oakcloud's entries carry the full tag; a custom entry is written without its "custom." prefix.
export function definitionKey(entry: Record<string, unknown>): string | null {
  return typeof entry.key === "string" ? entry.key.trim() : null;
}
