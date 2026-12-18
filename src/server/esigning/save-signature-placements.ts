import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { requirePermission } from "@/lib/permissions/require-permission";
import { acceptPlacements } from "./accept-placements";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import type { PlacedBox, PlacementAnswer } from "./placement-types";
import { syncSignerDocuments } from "./sync-signer-documents";
import { writeEnvelopeEvent } from "./write-envelope-event";

const LABELS: Record<string, string> = { SIGNATURE: "Signature", DATE_SIGNED: "Date signed" };

// Saves the AI's valid proposals as ordinary fields, in one transaction. Refs and fields are read again inside it, so a field
// saved while the AI was answering is never overlapped. Existing fields are never moved or removed.
export async function saveSignaturePlacements(
  ctx: Ctx,
  envelopeId: string,
  answer: PlacementAnswer,
): Promise<{ count: number; stillMissing: boolean }> {
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertDraftEnvelope(envelope);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const signers = await tx.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
      select: { id: true },
    });
    const documents = await tx.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true },
      orderBy: { sortOrder: "asc" },
    });
    const fields = await tx.esigningDocumentFieldDefinition.findMany({
      where: { envelopeId: envelope.id },
      select: {
        recipientId: true,
        documentId: true,
        type: true,
        pageNumber: true,
        xPercent: true,
        yPercent: true,
        widthPercent: true,
        heightPercent: true,
        sortOrder: true,
      },
    });
    const liveSigners = new Set(signers.map((signer) => signer.id));
    const liveDocuments = new Set(documents.map((document) => document.id));
    const signerMap = new Map([...answer.signers].filter(([, id]) => liveSigners.has(id)));
    const documentMap = new Map([...answer.documents].filter(([, entry]) => liveDocuments.has(entry.id)));
    const placed: PlacedBox[] = fields.map((field) => ({
      documentId: field.documentId,
      recipientId: field.recipientId,
      type: field.type,
      pageNumber: field.pageNumber,
      rect: {
        xPercent: Number(field.xPercent),
        yPercent: Number(field.yPercent),
        widthPercent: Number(field.widthPercent),
        heightPercent: Number(field.heightPercent),
      },
    }));
    const accepted = acceptPlacements({ proposals: answer.proposals, documents: documentMap, signers: signerMap, placed });

    // New fields go after each document's highest sort order.
    const nextOrder = new Map<string, number>();
    for (const field of fields) nextOrder.set(field.documentId, Math.max(nextOrder.get(field.documentId) ?? -1, field.sortOrder));
    if (accepted.length > 0) {
      await tx.esigningDocumentFieldDefinition.createMany({
        data: accepted.map((box) => {
          const sortOrder = (nextOrder.get(box.documentId) ?? -1) + 1;
          nextOrder.set(box.documentId, sortOrder);
          return {
            workspaceId: ctx.workspaceId,
            envelopeId: envelope.id,
            documentId: box.documentId,
            recipientId: box.recipientId,
            type: box.type as "SIGNATURE" | "DATE_SIGNED",
            pageNumber: box.pageNumber,
            xPercent: box.rect.xPercent,
            yPercent: box.rect.yPercent,
            widthPercent: box.rect.widthPercent,
            heightPercent: box.rect.heightPercent,
            required: true,
            label: LABELS[box.type] ?? null,
            sortOrder,
          };
        }),
      });
      await syncSignerDocuments(tx, ctx, envelope.id);
      await writeAudit(tx, ctx, {
        action: "ESIGNING_FIELDS_AUTO_PLACED",
        resource: "esigning",
        resourceId: envelope.id,
        summary: "Placed " + countNoun(accepted.length, "field") + " suggested by AI on " + envelope.title,
      });
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: envelope.id,
        action: "CORRECTED",
        metadata: { change: "fields_auto", count: accepted.length },
      });
    }

    const everything = [...placed, ...accepted];
    const signatures = everything.filter((box) => box.type === "SIGNATURE" && liveSigners.has(box.recipientId));
    const stillMissing =
      signers.some((signer) => !signatures.some((box) => box.recipientId === signer.id)) ||
      documents.some((document) => !signatures.some((box) => box.documentId === document.id));
    return { count: accepted.length, stillMissing };
  });
}
