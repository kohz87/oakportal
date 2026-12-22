import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { readPageCount } from "../read-page-count";
import { writeEnvelopeEvent } from "../write-envelope-event";
import { anchorBox } from "./anchor-box";
import { DOCUMENT_REFRESHED } from "./document-refreshed";
import { loadEnvelopeAnchors } from "./load-envelope-anchors";
import { placeAnchoredFields } from "./place-anchored-fields";

// A document that was unlocked, changed and finalised again is brought up to date in every envelope not sent yet: its fingerprint and pages,
// and the boxes on its signature blocks, which move with the text. A box a person placed stays where it is (on the last page when its page is
// gone) and is pointed out (findMovedPageWarnings). An envelope that was sent is never touched. Runs in the transaction that finalises the
// document, after its row is locked; each envelope's row is locked next, so none can be sent in between.
export async function refreshDraftEnvelopes(tx: ScopedTx, ctx: Ctx, input: { generatedDocumentId: string; pdf: Uint8Array }): Promise<void> {
  const originalHash = createHash("sha256").update(input.pdf).digest("hex");
  const documents = await tx.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId: input.generatedDocumentId, originalHash: { not: originalHash }, envelope: { status: "DRAFT", deletedAt: null } },
    select: { id: true, envelopeId: true },
    orderBy: { envelopeId: "asc" },
  });
  if (documents.length === 0) return;
  const pageCount = await readPageCount(input.pdf);
  for (const { id: documentId, envelopeId } of documents) {
    const locked = await tx.$queryRaw<{ id: string }[]>(
      Prisma.sql`SELECT "id" FROM "EsigningEnvelope" WHERE "id" = ${envelopeId} AND "workspaceId" = ${ctx.workspaceId} AND "status" = 'DRAFT' FOR UPDATE`,
    );
    if (locked.length === 0) continue;
    await tx.esigningEnvelopeDocument.update({ where: { id: documentId }, data: { originalHash, pageCount, fileSize: input.pdf.byteLength } });
    const anchors = (await loadEnvelopeAnchors(tx, envelopeId)).find((document) => document.documentId === documentId)?.anchors ?? [];
    const byKey = new Map(anchors.map((anchor) => [anchor.key, anchor]));
    const fields = await tx.esigningDocumentFieldDefinition.findMany({ where: { documentId }, select: { id: true, anchorKey: true, pageNumber: true } });
    const empty = new Set((await tx.esigningDocumentFieldDefinition.findMany({ where: { documentId, values: { none: {} } }, select: { id: true } })).map((field) => field.id));
    let handPlaced = 0;
    for (const field of fields) {
      const anchor = field.anchorKey === null ? undefined : byKey.get(field.anchorKey);
      if (anchor) {
        const { pageNumber, xPercent, yPercent, widthPercent, heightPercent } = anchorBox(anchor);
        await tx.esigningDocumentFieldDefinition.update({ where: { id: field.id }, data: { pageNumber, xPercent, yPercent, widthPercent, heightPercent } });
      } else if (field.anchorKey !== null && empty.has(field.id)) {
        // Its signature block is no longer in the document.
        await tx.esigningDocumentFieldDefinition.delete({ where: { id: field.id } });
      } else {
        handPlaced += 1;
        await tx.esigningDocumentFieldDefinition.update({ where: { id: field.id }, data: { anchorKey: null, pageNumber: Math.min(field.pageNumber, pageCount) } });
      }
    }
    await placeAnchoredFields(tx, ctx, envelopeId, { documentId });
    await writeEnvelopeEvent(tx, ctx, { envelopeId, action: "CORRECTED", metadata: { change: DOCUMENT_REFRESHED, envelopeDocumentId: documentId, handPlaced } });
  }
}
