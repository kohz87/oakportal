import { countBy } from "./count-by";

// Ids of contacts that share an ID-number hash or a canonical name with another contact. Only these can be
// duplicate pairs, so the other contacts never need their details loaded.
export function sharedIdentityIds(contacts: readonly { id: string; canonicalName: string | null; idNumberHash: string | null }[]): Set<string> {
  const hashCounts = countBy(contacts, (contact) => contact.idNumberHash);
  const nameCounts = countBy(contacts, (contact) => contact.canonicalName);
  const ids = new Set<string>();
  for (const contact of contacts) {
    const sharedHash = contact.idNumberHash !== null && (hashCounts.get(contact.idNumberHash) ?? 0) > 1;
    const sharedName = contact.canonicalName !== null && (nameCounts.get(contact.canonicalName) ?? 0) > 1;
    if (sharedHash || sharedName) ids.add(contact.id);
  }
  return ids;
}
