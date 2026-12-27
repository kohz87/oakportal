import { groupSamePerson, type PersonRecord } from "@/lib/contacts/group-same-person";

export type AnchorPerson = PersonRecord & { key: string; officerId: string | null };
/** keys: those the documents have for them, where that is known (readSignerKeys). */
export type AnchorSigner = PersonRecord & { id: string; officerId: string | null; keys?: readonly string[] };

// Which signer each person of the signature blocks is: the one noted for their key, else the one with the same post, contact or ID number (groupSamePerson). A name never says it, and neither do two signers that fit: whoever is left out is for a
// person to assign.
export function matchSigners(people: readonly AnchorPerson[], signers: readonly AnchorSigner[]): Map<string, string> {
  const isSame = (person: AnchorPerson, signer: AnchorSigner) => (person.officerId !== null && person.officerId === signer.officerId) || groupSamePerson([person, signer]).length === 1;
  const matches = new Map<string, string>();
  for (const person of people) {
    const noted = signers.filter(({ keys }) => keys?.includes(person.key));
    const found = noted.length > 0 ? noted : signers.filter((signer) => isSame(person, signer));
    if (found.length === 1) matches.set(person.key, found[0]!.id);
  }
  return matches;
}
