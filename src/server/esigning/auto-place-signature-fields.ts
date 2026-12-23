import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadEnvelopeAnchors } from "./anchors/load-envelope-anchors";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { autoPlaceLayout } from "./auto-place-layout";
import { findFreeBlock } from "./find-free-block";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";
import { syncSignerDocuments } from "./sync-signer-documents";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Puts a signature and a date for each signer on the last page of each document where they have no signature yet, stacked.
// Fields already placed are never moved or deleted. A document with signature blocks of its own is left alone: its boxes go on those
// (placeAnchoredFields), and a block nobody matches waits for a person. So is one that goes along to be read.
export async function autoPlaceSignatureFields(ctx: Ctx, input: unknown): Promise<{ count: number }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  if (!agentActPasses(ctx, "prepare_envelope")) personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const withBlocks = (await loadEnvelopeAnchors(scoped, envelope.id)).map((document) => document.documentId);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: envelope.id, id: { notIn: withBlocks }, OR: [{ toRead: null }, { toRead: false }] },
    select: { id: true, pageCount: true },
    orderBy: { sortOrder: "asc" },
  });
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  // Every field already placed, of any type: a new block must not cover one.
  const placed = await scoped.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId: envelope.id },
    select: { recipientId: true, documentId: true, type: true, pageNumber: true, xPercent: true, yPercent: true, widthPercent: true, heightPercent: true },
  });
  const has = new Set(placed.map((field) => field.documentId + "|" + field.recipientId + "|" + field.type));
  // The usual rows of the block, one per signer.
  const layout = autoPlaceLayout(signers.length);

  let count = 0;
  await scoped.$transaction(async (tx) => {
    for (const document of documents) {
      const taken = placed
        .filter((field) => field.documentId === document.id && field.pageNumber === document.pageCount)
        .map((field) => ({
          xPercent: Number(field.xPercent),
          yPercent: Number(field.yPercent),
          widthPercent: Number(field.widthPercent),
          heightPercent: Number(field.heightPercent),
        }));
      const rows = signers.flatMap((signer) => {
        const key = document.id + "|" + signer.id + "|";
        if (has.has(key + "SIGNATURE")) return [];
        const needsDate = !has.has(key + "DATE_SIGNED");
        const block = findFreeBlock(taken, layout, needsDate);
        const signature = { recipientId: signer.id, type: "SIGNATURE" as const, label: "Signature", rect: block.signature };
        taken.push(block.signature);
        if (!needsDate) return [signature];
        taken.push(block.date);
        return [signature, { recipientId: signer.id, type: "DATE_SIGNED" as const, label: "Date signed", rect: block.date }];
      });
      if (rows.length > 0) {
        await tx.esigningDocumentFieldDefinition.createMany({
          data: rows.map((row, index) => ({
            workspaceId: ctx.workspaceId,
            envelopeId: envelope.id,
            documentId: document.id,
            recipientId: row.recipientId,
            type: row.type,
            pageNumber: document.pageCount,
            xPercent: row.rect.xPercent,
            yPercent: row.rect.yPercent,
            widthPercent: row.rect.widthPercent,
            heightPercent: row.rect.heightPercent,
            required: true,
            label: row.label,
            sortOrder: index,
          })),
        });
        count += rows.length;
      }
    }
    await syncSignerDocuments(tx, ctx, envelope.id);
    await writeAudit(tx, ctx, {
      action: "ESIGNING_FIELDS_AUTO_PLACED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Placed " + count + " signature field(s) on " + envelope.title,
    });
    await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", metadata: { change: "fields_auto", count } });
  });
  return { count };
}
