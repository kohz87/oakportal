export interface Links {
  contactId: string | null;
  officerId: string | null;
}
export type AnchorPerson = Links & { key: string; name: string };
export type AnchorSigner = Links & { id: string; name: string };

// Which signer each person of the signature blocks is. First by the record both are linked to, then by exactly the same name, when only one
// person and one signer have it and neither is known to be somebody else. Everyone else is left out, for a person to assign: never guessed.
export function matchSigners(people: readonly AnchorPerson[], signers: readonly AnchorSigner[]): Map<string, string> {
  const same = (a: string | null, b: string | null) => a !== null && a === b;
  const linked = (person: AnchorPerson, signer: AnchorSigner) => same(person.contactId, signer.contactId) || same(person.officerId, signer.officerId);
  const differ = (a: string | null, b: string | null) => a !== null && b !== null && a !== b;
  const nameOf = (one: { name: string }) => one.name.trim().replace(/\s+/g, " ").toLowerCase();

  const matches = new Map<string, string>();
  for (const person of people) {
    const found = signers.filter((signer) => linked(person, signer));
    if (found.length === 1) matches.set(person.key, found[0]!.id);
  }
  const taken = new Set(matches.values());
  for (const person of people) {
    if (matches.has(person.key) || nameOf(person) === "" || people.filter((other) => nameOf(other) === nameOf(person)).length !== 1) continue;
    const found = signers.filter((signer) => nameOf(signer) === nameOf(person));
    const [signer] = found;
    if (found.length !== 1 || !signer || taken.has(signer.id)) continue;
    if (!differ(person.contactId, signer.contactId) && !differ(person.officerId, signer.officerId)) matches.set(person.key, signer.id);
  }
  return matches;
}
