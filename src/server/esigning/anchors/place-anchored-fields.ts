import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { anchorBox } from "./anchor-box";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { loadSignerMatches } from "./load-signer-matches";
import { BOX_SELECT } from "./box-select";
import { openSignLines } from "./open-sign-lines";

export interface AnchoredOnly {
  /** Only this document of the envelope. */
  documentId?: string;
  /** Only these signers. */
  recipientIds?: readonly string[];
}

// Puts a box on each line of the signature blocks of a draft's documents, for the signer who is that person (loadSignerMatches). Only where
// the signer has no signature on the document yet and nobody has a box on the block, so what a person changed there stays; every block left without
// one is listed (listUnassignedBlocks). Returns the ids of the boxes made. The caller checks that the envelope is a draft.
export async function placeAnchoredFields(tx: ScopedTx, ctx: Ctx, envelopeId: string, only: AnchoredOnly = {}): Promise<string[]> {
  const documents = (await loadEnvelopeAnchors(tx, envelopeId)).filter((document) => only.documentId === undefined || document.documentId === only.documentId);
  if (documents.length === 0) return [];
  const placed = await tx.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId },
    select: { documentId: true, recipientId: true, sortOrder: true, ...BOX_SELECT },
  });
  const ids: string[] = [];
  const pairs = new Map<string, { recipientId: string; documentId: string }>();
  for (const { documentId, anchors, records } of documents) {
    const here = placed.filter((field) => field.documentId === documentId);
    const signed = new Set(here.filter((field) => field.type === "SIGNATURE").map((field) => field.recipientId));
    const free = openSignLines(anchors, here).flatMap((block) => (block.untouched ? block.lines : []));
    const signerOf = await loadSignerMatches(tx, envelopeId, { anchors, records });
    let sortOrder = Math.max(-1, ...here.map((field) => field.sortOrder));
    for (const anchor of free) {
      const recipientId = anchor.person ? signerOf.get(personRecordKey(anchor.person.key)) : undefined;
      if (!recipientId || signed.has(recipientId) || (only.recipientIds && !only.recipientIds.includes(recipientId))) continue;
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
