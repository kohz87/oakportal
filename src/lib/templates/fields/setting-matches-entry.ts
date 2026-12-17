// True when a template entry is the definition of this key: its key equals it, or it is a custom entry written without "custom.".
// The same matching readFieldSpecs uses.
export function settingMatchesEntry(entry: unknown, key: string): boolean {
  if (!entry || typeof entry !== "object") return false;
  const record = entry as { key?: unknown; source?: unknown };
  if (typeof record.key !== "string") return false;
  return record.key.trim() === key || (record.source === "custom" && "custom." + record.key.trim() === key);
}
