import type { Ctx } from "@/lib/ctx/types";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { countTypedLines } from "@/lib/templates/signatures/count-typed-lines";
import type { SignMark } from "@/lib/templates/signatures/sign-mark";
import { whoSigns } from "@/lib/templates/signatures/who-signs";
import { matchSigners } from "@/server/esigning/anchors/match-signers";
import { loadSignPeople } from "./load-sign-people";

// inBlock: a signature block names them. Everyone else was picked for a document that has none.
export type PlannedSigner = { key: string; name: string; role: string; email: string; address: string; contactId: string | null; officerId: string | null; inBlock: boolean };

export type SigningPlan = {
  signers: PlannedSigner[];
  // toRead: nobody signs it; it goes along with those that are signed. toPlace: it is signed, but no block says where.
  documents: { id: string; toRead: boolean; toPlace: boolean }[];
};

export type DocumentToSign = {
  id: string;
  // The signature blocks it prints.
  marks: readonly SignMark[];
  html?: string;
  // It is made from a Word file, whose places to sign are not known.
  word?: boolean;
  picked?: readonly { key: string; name: string }[];
  // What was typed in it about an agreement's people (typedPeople), for whom no record says it.
  typed?: ReadonlyMap<string, { email: string; role: string }>;
};

// Who signs a company's documents, read from the signature blocks they print. The same rules that put the boxes in the envelope (matchSigners) say which signer each block is for; one
// they cannot give to anybody is left for a person in e-signing. A document without a block goes along to be read beside others that have one, unless it is of a Word file or has a line
// typed to sign on ("____"): that is signed by everybody, and by those picked for it.
export async function planSigners(ctx: Ctx, input: { companyId: string; documents: readonly DocumentToSign[] }): Promise<SigningPlan> {
  const lines = input.documents.flatMap(({ marks }) => marks.map((mark) => ({ mark, key: mark.person ? personRecordKey(mark.person.key) : null })));
  const signs = whoSigns(lines.map(({ mark }) => mark));
  const typed = new Map(input.documents.flatMap((one) => [...(one.typed ?? [])]));
  const documents = input.documents.map(({ id, marks, html = "", word = false }) => {
    const toRead = marks.length === 0 && lines.length > 0 && !word && countTypedLines(html) === 0;
    return { id, toRead, toPlace: marks.length === 0 && !toRead };
  });
  const picked = input.documents.flatMap((one, at) => (documents[at]!.toPlace ? (one.picked ?? []) : []));
  const named = new Map([...lines.flatMap(({ key, mark }) => (key === null ? [] : [[key, mark.person!.name] as const])), ...picked.map(({ key, name }) => [key, name] as const)]);
  const groups = await loadSignPeople(ctx, input.companyId, [...named].map(([key, name]) => ({ key, name })));
  const candidates = groups.map(({ people, source }) => ({ id: people[0]!.key, name: people[0]!.name, contactId: source.contactId, officerId: source.officerId }));
  const signerOf = matchSigners(groups.flatMap(({ people }) => people), candidates);

  const signers = groups.flatMap(({ people, source }): PlannedSigner[] => {
    const { key, name } = people[0]!;
    const said = people.flatMap((person) => typed.get(person.key) ?? [])[0];
    const own = lines.filter((line) => line.key !== null && signerOf.get(line.key) === key);
    const inBlock = own.some((line) => signs.has(line.key!));
    if (!inBlock && !picked.some((one) => people.some((person) => person.key === one.key))) return [];
    const roles = [...new Set(own.flatMap(({ mark }) => mark.role.trim() || []))].join(", ");
    return [{ key, name: name.slice(0, 200), role: (roles || said?.role || source.posts || "Signer").slice(0, 100), email: said?.email || source.email, address: source.address.slice(0, 500), contactId: source.contactId, officerId: source.officerId, inBlock }];
  });
  return { signers, documents };
}
