import { nameMatchKey } from "@/lib/contacts/name-match-key";
import { countBy } from "./count-by";

// Ids of contacts that share an ID-number hash or a matching name (see nameMatchKey) with another contact. Only these can be
// duplicate pairs, so the other contacts never need their details loaded.
export function sharedIdentityIds(contacts: readonly { id: string; fullName: string; idNumberHash: string | null }[]): Set<string> {
  const hashCounts = countBy(contacts, (contact) => contact.idNumberHash);
  const nameCounts = countBy(contacts, (contact) => nameMatchKey(contact.fullName));
  const ids = new Set<string>();
  for (const contact of contacts) {
    const sharedHash = contact.idNumberHash !== null && (hashCounts.get(contact.idNumberHash) ?? 0) > 1;
    const sharedName = (nameCounts.get(nameMatchKey(contact.fullName)) ?? 0) > 1;
    if (sharedHash || sharedName) ids.add(contact.id);
  }
  return ids;
}
