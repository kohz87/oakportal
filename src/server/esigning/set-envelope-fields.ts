import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { anchorKeyAt } from "./anchors/anchor-key-at";
import { chosenLine } from "./anchors/chosen-line";
import { keepChosenSigners } from "./anchors/keep-chosen-signers";
import { loadEnvelopeAnchors } from "./anchors/load-envelope-anchors";
import { assertDocumentsSeen } from "./assert-documents-seen";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { holdDraftEnvelope } from "./hold-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { setEnvelopeFieldsSchema } from "./schemas";
import { syncSignerDocuments } from "./sync-signer-documents";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Replaces every field of a draft. Each field must sit on a page of its document and belong to a signer of the envelope.
// Who signs which document follows from the fields (see syncSignerDocuments). A field that stands exactly on a line of a signature block belongs to
// that line (anchorKey); one put anywhere else is the person's own. Whom a person chose for a line (chosen) is noted. A field that did not change keeps the date it was placed. A page says which
// documents it showed (seen), and is refused when they are others now.
export async function setEnvelopeFields(ctx: Ctx, input: unknown): Promise<{ count: number }> {
  const data = parseOrThrow(setEnvelopeFieldsSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true },
  });
  const signerIds = new Set(signers.map((signer) => signer.id));

  await scoped.$transaction(async (tx) => {
    // From here on nobody can send the envelope or bring a document in it up to date, so the places are on the pages they were chosen on.
    await holdDraftEnvelope(tx, ctx.workspaceId, envelope.id);
    const documents = await tx.esigningEnvelopeDocument.findMany({ where: { envelopeId: envelope.id }, select: { id: true, pageCount: true, fileName: true, originalHash: true } });
    if (data.seen) assertDocumentsSeen(documents, data.seen);
    const byId = new Map(documents.map((document) => [document.id, document]));
    data.fields.forEach((field) => {
      const document = byId.get(field.envelopeDocumentId);
      if (!document) throw new ValidationError("A field points at a document that is not in this envelope.");
      if (field.page > document.pageCount) {
        throw new ValidationError("A field is on page " + field.page + ", but " + document.fileName + " has " + document.pageCount + ".");
      }
      if (!signerIds.has(field.recipientId)) {
        throw new ValidationError("A field belongs to someone who does not sign this envelope.");
      }
    });
    const anchors = new Map((await loadEnvelopeAnchors(tx, envelope.id)).map((document) => [document.documentId, document.anchors]));
    const before = await tx.esigningDocumentFieldDefinition.findMany({ where: { envelopeId: envelope.id } });
    const placeOf = (field: { documentId: string; pageNumber: number; xPercent: number; yPercent: number; widthPercent: number; heightPercent: number }) =>
      [field.documentId, field.pageNumber, ...[field.xPercent, field.yPercent, field.widthPercent, field.heightPercent].map((side) => side.toFixed(4))].join("|");
    const placedAt = new Map(before.map((field) => [placeOf(field), field.createdAt]));
    await tx.esigningDocumentFieldDefinition.deleteMany({ where: { envelopeId: envelope.id } });
    const chosen: Record<string, string> = {};
    if (data.fields.length > 0) {
      await tx.esigningDocumentFieldDefinition.createMany({
        data: data.fields.map((field, index) => {
          const box = {
            documentId: field.envelopeDocumentId,
            type: field.type,
            pageNumber: field.page,
            xPercent: field.x,
            yPercent: field.y,
            widthPercent: field.width,
            heightPercent: field.height,
          };
          const anchorKey = anchorKeyAt(anchors.get(field.envelopeDocumentId) ?? [], box);
          if (field.chosen && anchorKey !== null) chosen[chosenLine(field.envelopeDocumentId, anchorKey)] = field.recipientId;
          return {
            ...box,
            workspaceId: ctx.workspaceId,
            envelopeId: envelope.id,
            recipientId: field.recipientId,
            required: field.required,
            label: field.label,
            sortOrder: index,
            anchorKey,
            createdAt: placedAt.get(placeOf(box)),
          };
        }),
      });
    }
    await keepChosenSigners(tx, envelope.id, chosen);
    await syncSignerDocuments(tx, ctx, envelope.id);
    await writeAudit(tx, ctx, {
      action: "ESIGNING_FIELDS_SET",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Placed " + data.fields.length + " field(s) on " + envelope.title,
    });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId: envelope.id,
      action: "CORRECTED",
      metadata: { change: "fields", count: data.fields.length },
    });
  });
  return { count: data.fields.length };
}
