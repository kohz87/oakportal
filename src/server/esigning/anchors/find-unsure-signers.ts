import { areTwoPeople } from "@/lib/contacts/are-two-people";
import { isSameName } from "@/lib/contacts/is-same-name";
import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadKeyOwners } from "@/server/generation/signing/load-key-owners";
import { anchorBox } from "./anchor-box";
import { blockWho } from "./block-who";
import { chosenLine } from "./chosen-line";
import { chosenSigners } from "./chosen-signers";
import type { UnassignedBlock } from "./list-unassigned-blocks";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { partedLines } from "./parted-lines";

/** block: the signature block they stand on, with the lines that have a box. */
export type UnsureSigner = { recipientId: string; block: UnassignedBlock };

type Db = Parameters<typeof loadEnvelopeAnchors>[0] & Parameters<typeof loadKeyOwners>[0] & Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeRecipient" | "esigningDocumentFieldDefinition">;

// The signers of a draft envelope from before (no peopleBy: createEnvelopeDraft) who stand on the signature block of somebody else of their name: a name joined the two then, and the company's records now show two people (areTwoPeople: other
// contacts or other ID numbers). Where the records say less, the draft stands as whoever made it saw it. So does a line somebody chose the signer for since (chosenSigners).
// In any draft also the lines whose signer stood for two entries that were taken apart since (partedLines), unless the two are one again.
export async function findUnsureSigners(db: Db, envelopeId: string): Promise<UnsureSigner[]> {
  const envelope = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { status: true, metadata: true } });
  if (envelope?.status !== "DRAFT") return [];
  const parted = partedLines(envelope.metadata);
  const isByRecord = isRecord(envelope.metadata) && envelope.metadata.peopleBy === "record";
  if (isByRecord && Object.keys(parted).length === 0) return [];
  const documents = await loadEnvelopeAnchors(db, envelopeId);
  if (documents.length === 0) return [];
  const [fields, signers] = await Promise.all([
    db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, anchorKey: { not: null } }, select: { documentId: true, recipientId: true, anchorKey: true } }),
    db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER", removedAt: null }, select: { id: true, name: true, contactId: true, officerId: true } }),
  ]);
  const chosen = chosenSigners(envelope.metadata);
  const recordOf = ({ contactId, officerId }: (typeof signers)[number]) => (officerId ? "officer:" + officerId : contactId ? "contact:" + contactId : null);
  const keys = documents.flatMap(({ anchors, records }) => [...anchors.flatMap(({ person }) => (person ? [personRecordKey(person.key)] : [])), ...[...records.values()].flat()]);
  // A signer's contact is also known by its posts and holdings.
  const contacts = { contactId: { in: signers.flatMap(({ contactId }) => contactId ?? []) } };
  const [posts, holdings] = await Promise.all([db.companyOfficer.findMany({ where: contacts, select: { id: true } }), db.companyShareholder.findMany({ where: contacts, select: { id: true } })]);
  const owners = await loadKeyOwners(db, [...keys, ...signers.flatMap((signer) => recordOf(signer) ?? []), ...posts.map(({ id }) => "officer:" + id), ...holdings.map(({ id }) => "shareholder:" + id)]);
  const ownerOf = (key: string) => owners.find((one) => one.key === key)!;
  const recordsOf = (signer: (typeof signers)[number], record: string) => [{ ...ownerOf(record), contactId: signer.contactId ?? ownerOf(record).contactId }, ...owners.filter(({ contactId }) => contactId !== null && contactId === signer.contactId)];
  const found = new Map<string, UnsureSigner>();
  for (const { documentId, fileName, anchors, records } of documents) {
    for (const field of fields.filter((one) => one.documentId === documentId)) {
      const [anchor, signer] = [anchors.find(({ key }) => key === field.anchorKey), signers.find(({ id }) => id === field.recipientId)];
      const record = signer && recordOf(signer);
      if (!anchor?.person || !record || chosen[chosenLine(documentId, anchor.key)] === signer.id) continue;
      const isParted = parted[chosenLine(documentId, anchor.key)] === signer.id;
      if (!isParted && (isByRecord || !isSameName(anchor.person.name, signer.name))) continue;
      const key = personRecordKey(anchor.person.key);
      const read = (records.get(key) ?? []).map(ownerOf).filter(({ hasRecord }) => hasRecord);
      const people = read.length > 0 ? read : [ownerOf(key)];
      const contactsOfSigner = [signer.contactId, ownerOf(record).contactId];
      const isSigner = (one: (typeof people)[number]) => one.key === record || (one.contactId !== null && contactsOfSigner.includes(one.contactId));
      if (isParted ? people.every(isSigner) : !people.some((one) => areTwoPeople([one], recordsOf(signer, record)))) continue;
      const block = anchor.key.slice(0, anchor.key.lastIndexOf("|"));
      const before = found.get(documentId + block + signer.id)?.block.boxes ?? [];
      found.set(documentId + block + signer.id, { recipientId: signer.id, block: { key: block, documentId, fileName, who: blockWho(anchor), personKey: null, page: anchor.page, boxes: [...before, anchorBox(anchor)] } });
    }
  }
  return [...found.values()];
}
