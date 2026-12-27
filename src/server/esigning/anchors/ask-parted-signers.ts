import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadKeyOwners } from "@/server/generation/signing/load-key-owners";
import { blockWho } from "./block-who";
import { chosenLine } from "./chosen-line";
import { CHOSEN_SIGNERS, chosenSigners } from "./chosen-signers";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { PARTED_LINES, partedLines } from "./parted-lines";

type Block = { who: string; people: Set<number>; lines: string[] };

// After two entries of a company were taken apart (undoSamePerson): the draft envelopes where one signer stands on the signature blocks of both. The signer keeps their own block, by the post or contact they were added by, else the first; the
// lines of the other are noted, so that findUnsureSigners asks who signs there before it is sent. records: the entries that lost the contact, "officer:<id>". Runs in the caller's transaction, after the entries were written.
export async function askPartedSigners(tx: ScopedTx, contactId: string, records: readonly string[]): Promise<{ id: string; title: string }[]> {
  const posts = await tx.companyOfficer.findMany({ where: { OR: [{ contactId }, { id: { in: records.map((key) => key.slice(key.indexOf(":") + 1)) } }] }, select: { id: true } });
  const signers = await tx.esigningEnvelopeRecipient.findMany({
    where: { type: "SIGNER", removedAt: null, OR: [{ contactId }, { officerId: { in: posts.map(({ id }) => id) } }], envelope: { status: "DRAFT", deletedAt: null } },
    select: { id: true, envelopeId: true, contactId: true, officerId: true },
  });
  const asked: { id: string; title: string }[] = [];
  for (const envelopeId of [...new Set(signers.map((signer) => signer.envelopeId))].sort()) {
    // Holds the envelope, unless it went out meanwhile.
    if ((await tx.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT", deletedAt: null }, data: { status: "DRAFT" } })).count === 0) continue;
    const documents = await loadEnvelopeAnchors(tx, envelopeId);
    const fields = await tx.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, anchorKey: { not: null } }, select: { documentId: true, recipientId: true, anchorKey: true } });
    const own = signers.filter((signer) => signer.envelopeId === envelopeId);
    const recordOf = ({ officerId, contactId: linked }: (typeof own)[number]) => (officerId ? "officer:" + officerId : "contact:" + linked);
    const keys = documents.flatMap(({ anchors, records: read }) => [...anchors.flatMap(({ person }) => (person ? [personRecordKey(person.key)] : [])), ...[...read.values()].flat()]);
    const owners = await loadKeyOwners(tx, [...keys, ...own.map(recordOf)]);
    const groups = groupSamePerson(owners);
    const personOf = (key: string) => groups.findIndex((group) => group.some((one) => one.key === key));
    const isParted = (key: string) => records.includes(key) || owners.some((one) => one.key === key && one.contactId === contactId);
    const lines: Record<string, string> = {};
    for (const signer of own) {
      const blocks = new Map<string, Block>();
      for (const { documentId, anchors, records: read } of documents) {
        for (const anchor of anchors) {
          if (!anchor.person || !fields.some((field) => field.documentId === documentId && field.anchorKey === anchor.key && field.recipientId === signer.id)) continue;
          const key = personRecordKey(anchor.person.key);
          const held = (read.get(key) ?? []).filter((record) => owners.some((one) => one.key === record && one.hasRecord));
          const of = held.length > 0 ? held : [key];
          if (!of.some(isParted)) continue;
          const at = documentId + "|" + anchor.key.slice(0, anchor.key.lastIndexOf("|"));
          blocks.set(at, { who: blockWho(anchor), people: new Set(of.map(personOf)), lines: [...(blocks.get(at)?.lines ?? []), chosenLine(documentId, anchor.key)] });
        }
      }
      const all = [...blocks.values()];
      if (new Set(all.flatMap(({ people }) => [...people])).size < 2) continue;
      // A block can stand for either of the two where the document has one key for both: then what they sign as tells the blocks apart.
      const isOnly = ({ people }: Block, person: number) => people.size === 1 && people.has(person);
      const person = [personOf(recordOf(signer)), ...all[0]!.people].find((one) => all.some((block) => isOnly(block, one)));
      const kept = person === undefined ? [all[0]!.who] : all.filter((block) => isOnly(block, person)).map(({ who }) => who);
      for (const block of all) if (person !== undefined && block.people.size === 1 ? !block.people.has(person) : !kept.includes(block.who)) for (const line of block.lines) lines[line] = signer.id;
    }
    if (Object.keys(lines).length === 0) continue;
    const { title, metadata } = await tx.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { title: true, metadata: true } });
    const chosen = Object.fromEntries(Object.entries(chosenSigners(metadata)).filter(([line]) => !(line in lines)));
    await tx.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: toInputJson({ ...(isRecord(metadata) ? metadata : {}), [CHOSEN_SIGNERS]: chosen, [PARTED_LINES]: { ...partedLines(metadata), ...lines } }) } });
    asked.push({ id: envelopeId, title });
  }
  return asked;
}
