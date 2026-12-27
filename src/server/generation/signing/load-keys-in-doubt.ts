import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { loadKeyOwners } from "./load-key-owners";

// The keys of a document from before that now mean two people: what was read from another post or holding under them (recordsOfKeys) is not known to be the same person's. Who signs for such a key is asked again. A record that is gone
// says nothing against it.
export async function loadKeysInDoubt(db: Parameters<typeof loadKeyOwners>[0], records: ReadonlyMap<string, readonly string[]>): Promise<Set<string>> {
  if (records.size === 0) return new Set();
  const owners = await loadKeyOwners(db, [...records].flatMap(([key, own]) => [key, ...own]));
  const ownerOf = (key: string) => owners.find((one) => one.key === key)!;
  return new Set([...records].flatMap(([key, own]) => (own.some((record) => ownerOf(record).hasRecord && groupSamePerson([ownerOf(key), ownerOf(record)]).length > 1) ? [key] : [])));
}
