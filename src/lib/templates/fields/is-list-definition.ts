const LIST_FIELD_KINDS = ["repeaterName", "documentPerPerson", "contactShortlist"];

// True for a template entry that names a repeating list, not a value to ask for: Oakcloud's "repeaterName", "documentPerPerson"
// and "contactShortlist" entries, and any key or string under "repeat.". These are never shown as shared values.
export function isListDefinition(entry: unknown): boolean {
  if (typeof entry === "string") return entry.trim().startsWith("repeat.");
  if (!entry || typeof entry !== "object") return false;
  const record = entry as { fieldKind?: unknown; key?: unknown };
  if (typeof record.fieldKind === "string" && LIST_FIELD_KINDS.includes(record.fieldKind)) return true;
  return typeof record.key === "string" && record.key.trim().startsWith("repeat.");
}
