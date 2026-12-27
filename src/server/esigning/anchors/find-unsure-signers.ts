import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadKeyOwners } from "@/server/generation/signing/load-key-owners";
import { loadKeysInDoubt } from "@/server/generation/signing/load-keys-in-doubt";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";

export type UnsureSigner = { recipientId: string; envelopeDocumentId: string; message: string };

type Db = Parameters<typeof loadEnvelopeAnchors>[0] & Parameters<typeof loadKeyOwners>[0] & Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeRecipient" | "esigningDocumentFieldDefinition">;

// The signers of a draft envelope from before (no peopleBy: createEnvelopeDraft) who stand on the signature block of somebody else of their name: a name joined them then, and the records do not say that they are one person. It opens as it was; who
// signs there is asked before it is sent. One without a contact or a post is nobody else, so it is left alone.
export async function findUnsureSigners(db: Db, envelopeId: string): Promise<UnsureSigner[]> {
  const envelope = await db.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { status: true, metadata: true } });
  if (envelope?.status !== "DRAFT" || (isRecord(envelope.metadata) && envelope.metadata.peopleBy === "record")) return [];
  const documents = await loadEnvelopeAnchors(db, envelopeId);
  if (documents.length === 0) return [];
  const [fields, signers] = await Promise.all([
    db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, anchorKey: { not: null } }, select: { documentId: true, recipientId: true, anchorKey: true } }),
    db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER", removedAt: null }, select: { id: true, name: true, contactId: true, officerId: true } }),
  ]);
  const found = new Map<string, UnsureSigner>();
  for (const { documentId, fileName, anchors, records } of documents) {
    const doubted = await loadKeysInDoubt(db, records);
    for (const field of fields.filter((one) => one.documentId === documentId)) {
      const [person, signer] = [anchors.find(({ key }) => key === field.anchorKey)?.person, signers.find(({ id }) => id === field.recipientId)];
      const record = signer?.officerId ? "officer:" + signer.officerId : signer?.contactId ? "contact:" + signer.contactId : null;
      if (!person || !signer || record === null || person.name.trim().toLowerCase() !== signer.name.trim().toLowerCase()) continue;
      const key = personRecordKey(person.key);
      const [block, own] = await loadKeyOwners(db, [key, record]).then((owners) => [owners.find((one) => one.key === key)!, owners.find((one) => one.key === record)!]);
      const isKnown = block.hasRecord || block.contactId !== null;
      if (!doubted.has(key) && (!isKnown || key === record || groupSamePerson([block, { ...own, contactId: signer.contactId ?? own.contactId }]).length === 1)) continue;
      found.set(documentId + signer.id, { recipientId: signer.id, envelopeDocumentId: documentId, message: fileName + " has a signature block for “" + person.name + "” who may be somebody else than the signer of that name: only the name is the same. Add a signer for that block, or link both to one contact on the company’s page." });
    }
  }
  return [...found.values()];
}
