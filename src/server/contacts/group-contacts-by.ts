// Groups contacts by a key. Empty keys (null or "") are left out: a contact with no hash or no name cannot match on it.
export function groupContactsBy<T extends { id: string }>(
  contacts: readonly T[],
  keyOf: (contact: T) => string | null,
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const contact of contacts) {
    const key = keyOf(contact);
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(contact);
    groups.set(key, group);
  }
  return groups;
}
