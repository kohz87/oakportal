import type { ScopedTx } from "@/lib/db/scoped-types";
import { envelopeLeftByBatch } from "./envelope-left-by-batch";

// The draft envelopes a batch began for some of these documents and was stopped in, untouched since: each with every one of the documents it was begun for, also those that are not in it yet. In a transaction it reads through that one only,
// so that many at the same moment never wait for each other's connections.
export async function halfMadeDrafts(db: Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeDocument" | "esigningEnvelopeRecipient" | "esigningDocumentFieldDefinition">, documentIds: readonly string[]): Promise<Map<string, string[]>> {
  const begun = await db.esigningEnvelope.findMany({ where: { deletedAt: null, status: "DRAFT", metadata: { path: ["madeByBatch"], equals: false } }, select: { id: true } });
  const half = new Map<string, string[]>();
  for (const { id } of begun) {
    const left = envelopeLeftByBatch(db, id);
    const links = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId: id, generatedDocumentId: { in: [...documentIds] } }, select: { generatedDocumentId: true } });
    const own = [...new Set([...(await left.intended()), ...links.flatMap(({ generatedDocumentId }) => generatedDocumentId ?? [])])].filter((one) => documentIds.includes(one));
    if (own.length > 0 && (await left.untouched())) half.set(id, own);
  }
  return half;
}
