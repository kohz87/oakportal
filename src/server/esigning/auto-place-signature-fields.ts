import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { autoPlaceLayout } from "./auto-place-layout";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Puts a signature and a date for each signer on the last page of each document they sign, stacked.
// It replaces the signature blocks already on that last page; fields elsewhere are kept.
export async function autoPlaceSignatureFields(ctx: Ctx, input: unknown): Promise<{ count: number }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  if (!agentActPasses(ctx, "prepare_envelope")) personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: envelope.id },
    select: { id: true, pageCount: true },
    orderBy: { sortOrder: "asc" },
  });
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  const signerIds = new Set(signers.map((signer) => signer.id));
  const assignments = await scoped.esigningRecipientDocument.findMany({
    where: { envelopeId: envelope.id, recipient: { removedAt: null } },
    select: { recipientId: true, documentId: true },
  });

  let count = 0;
  await scoped.$transaction(async (tx) => {
    for (const document of documents) {
      const assigned = signers.filter((signer) =>
        assignments.some((row) => row.documentId === document.id && row.recipientId === signer.id && signerIds.has(signer.id)),
      );
      await tx.esigningDocumentFieldDefinition.deleteMany({
        where: {
          envelopeId: envelope.id,
          documentId: document.id,
          pageNumber: document.pageCount,
          type: { in: ["SIGNATURE", "DATE_SIGNED"] },
        },
      });
      const blocks = autoPlaceLayout(assigned.length);
      const rows = assigned.flatMap((signer, index) => {
        const block = blocks[index];
        if (!block) return [];
        return [
          { recipientId: signer.id, type: "SIGNATURE" as const, label: "Signature", rect: block.signature },
          { recipientId: signer.id, type: "DATE_SIGNED" as const, label: "Date signed", rect: block.date },
        ];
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
