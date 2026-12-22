import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { anchorBox } from "./anchor-box";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { loadSignerMatches } from "./load-signer-matches";

export interface AnchoredOnly {
  /** Only this document of the envelope. */
  documentId?: string;
  /** Only these signers. */
  recipientIds?: readonly string[];
}

// Puts a box on each line of the signature blocks of a draft's documents, for the signer who is that person (loadSignerMatches). Only where
// the signer has no signature on the document yet, so what a person changed there stays; a block with no matching signer is left alone
// (listUnassignedBlocks lists it). Returns the ids of the boxes made. The caller checks that the envelope is a draft.
export async function placeAnchoredFields(tx: ScopedTx, ctx: Ctx, envelopeId: string, only: AnchoredOnly = {}): Promise<string[]> {
  const documents = (await loadEnvelopeAnchors(tx, envelopeId)).filter((document) => only.documentId === undefined || document.documentId === only.documentId);
  if (documents.length === 0) return [];
  const placed = await tx.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId },
    select: { documentId: true, recipientId: true, type: true, anchorKey: true, sortOrder: true },
  });
  const ids: string[] = [];
  const pairs = new Map<string, { recipientId: string; documentId: string }>();
  for (const { documentId, anchors } of documents) {
    const here = placed.filter((field) => field.documentId === documentId);
    const signed = new Set(here.filter((field) => field.type === "SIGNATURE").map((field) => field.recipientId));
    const taken = new Set(here.map((field) => field.anchorKey));
    const signerOf = await loadSignerMatches(tx, envelopeId, anchors);
    let sortOrder = Math.max(-1, ...here.map((field) => field.sortOrder));
    for (const anchor of anchors) {
      const recipientId = anchor.person ? signerOf.get(personRecordKey(anchor.person.key)) : undefined;
      if (!recipientId || signed.has(recipientId) || taken.has(anchor.key) || (only.recipientIds && !only.recipientIds.includes(recipientId))) continue;
      sortOrder += 1;
      const row = await tx.esigningDocumentFieldDefinition.create({
        data: { workspaceId: ctx.workspaceId, envelopeId, documentId, recipientId, ...anchorBox(anchor), required: true, sortOrder, anchorKey: anchor.key },
        select: { id: true },
      });
      ids.push(row.id);
      pairs.set(recipientId + "|" + documentId, { recipientId, documentId });
    }
  }
  if (pairs.size > 0) {
    // Whoever has a box on a document signs it; the assignments already there stay.
    await tx.esigningRecipientDocument.createMany({
      data: [...pairs.values()].map((pair) => ({ workspaceId: ctx.workspaceId, envelopeId, ...pair })),
      skipDuplicates: true,
    });
  }
  return ids;
}
