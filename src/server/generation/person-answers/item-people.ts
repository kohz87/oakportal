// The party keys a batch item was made for, per section tag (configuration.people). Null when the item has none (made before people were
// picked, or an agent or engagement letter): those list whoever is there by default. Damaged data reads as null too.
export function itemPeople(configuration: unknown): Record<string, string[]> | null {
  if (!configuration || typeof configuration !== "object" || Array.isArray(configuration)) return null;
  const people = (configuration as { people?: unknown }).people;
  if (!people || typeof people !== "object" || Array.isArray(people)) return null;
  const result: Record<string, string[]> = {};
  for (const [tag, keys] of Object.entries(people)) {
    if (!Array.isArray(keys) || !keys.every((key) => typeof key === "string")) return null;
    result[tag] = keys as string[];
  }
  return result;
}
