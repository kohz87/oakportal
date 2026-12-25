import type { Ctx } from "@/lib/ctx/types";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { countTypedLines } from "@/lib/templates/signatures/count-typed-lines";
import type { SignMark } from "@/lib/templates/signatures/sign-mark";
import { matchSigners } from "@/server/esigning/anchors/match-signers";
import { loadSignPeople } from "./load-sign-people";

export type PlannedSigner = { key: string; name: string; role: string; email: string; address: string; contactId: string | null; officerId: string | null; documentIds: string[] };

export type SigningPlan = {
  signers: PlannedSigner[];
  // toRead: it has no place to sign, and goes along with those that have. Of a Word file (word) that is not known, so it is never marked here: a person says so.
  // typedLines: how many lines typed to sign on ("____") a document has that is only to read: nobody will sign them.
  documents: { id: string; name: string; toRead: boolean; typedLines?: number }[];
  // What nobody can settle but by placing it in e-signing, in words.
  problems: string[];
};

// Who signs a company's documents and where, read from the signature blocks they print (marks). The same rules that put the boxes in the envelope
// (matchSigners) say which signer each block is for, so a block no box would be put on is told here, before anything is sent.
export async function planSigners(ctx: Ctx, input: { companyId: string; documents: readonly { id: string; name: string; marks: readonly SignMark[]; html?: string; word?: boolean }[] }): Promise<SigningPlan> {
  const lines = input.documents.flatMap(({ id, name, marks }) => marks.map((mark) => ({ documentId: id, documentName: name, block: id + "|" + mark.key.slice(0, mark.key.lastIndexOf("|")), mark, key: mark.person ? personRecordKey(mark.person.key) : null })));
  const named = new Map(lines.flatMap(({ key, mark }) => (key === null ? [] : [[key, mark.person!.name] as const])));
  const groups = await loadSignPeople(ctx, input.companyId, [...named].map(([key, name]) => ({ key, name })));
  const candidates = groups.map(({ people, source }) => ({ id: people[0]!.key, name: people[0]!.name, contactId: source.contactId, officerId: source.officerId }));
  const signerOf = matchSigners(groups.flatMap(({ people }) => people), candidates);

  const problems = new Set<string>();
  for (const [block, one] of new Map(lines.map((line) => [line.block, line]))) {
    if (one.key !== null && signerOf.has(one.key)) {
      if (!lines.some((line) => line.block === block && line.mark.field === "signature")) problems.add(one.documentName + ": the place for " + one.mark.person!.name + " has no line to sign on.");
      continue;
    }
    const who = one.mark.person?.name.trim();
    problems.add(one.documentName + ": " + (who ? "it is not clear which signer " + who + " is." : "nobody is named where " + (one.mark.role.trim() ? "“" + one.mark.role.trim() + "”" : "somebody") + " signs."));
  }

  const signers = groups.flatMap(({ people, source }): PlannedSigner[] => {
    const { key, name } = people[0]!;
    const own = lines.filter((line) => line.key !== null && signerOf.get(line.key) === key);
    if (!own.some(({ mark }) => mark.field === "signature")) return [];
    const roles = [...new Set(own.flatMap(({ mark }) => mark.role.trim() || []))].join(", ");
    return [{ key, name: name.slice(0, 200), role: (roles || source.posts || "Signer").slice(0, 100), email: source.email, address: source.address.slice(0, 500), contactId: source.contactId, officerId: source.officerId, documentIds: [...new Set(own.map((line) => line.documentId))] }];
  });
  if (lines.length === 0) problems.add("No place to sign was found in these documents.");
  return {
    signers,
    documents: input.documents.map(({ id, name, marks, html = "", word = false }) => {
      const toRead = !word && lines.length > 0 && marks.length === 0;
      return { id, name, toRead, typedLines: toRead ? countTypedLines(html) : 0 };
    }),
    problems: [...problems],
  };
}
