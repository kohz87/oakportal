import { isListDefinition } from "@/lib/templates/fields/is-list-definition";

// Placeholder keys from a template's stored JSON. Entries are plain strings or objects with a "key" string. An entry that names a
// repeating list (Oakcloud's "repeaterName" and the like) is not a value to ask for, so it is left out.
export function readPlaceholderKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const keys = new Set<string>();
  for (const entry of value) {
    if (isListDefinition(entry)) continue;
    if (typeof entry === "string" && entry.trim()) keys.add(entry.trim());
    else if (entry && typeof entry === "object" && typeof (entry as { key?: unknown }).key === "string") {
      const key = ((entry as { key: string }).key).trim();
      if (key) keys.add(key);
    }
  }
  return [...keys];
}

