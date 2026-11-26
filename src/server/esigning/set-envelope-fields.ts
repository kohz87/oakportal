import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { setEnvelopeFieldsSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Replaces every field of a draft. Each field must sit on a page of its document and belong to a signer of that document.
export async function setEnvelopeFields(ctx: Ctx, input: unknown): Promise<{ count: number }> {
  const data = parseOrThrow(setEnvelopeFieldsSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: envelope.id },
    select: { id: true, pageCount: true, fileName: true },
  });
  const byId = new Map(documents.map((document) => [document.id, document]));
  const assignments = await scoped.esigningRecipientDocument.findMany({
    where: { envelopeId: envelope.id, recipient: { removedAt: null } },
    select: { recipientId: true, documentId: true },
  });
  const pairs = new Set(assignments.map((row) => row.recipientId + "|" + row.documentId));

  data.fields.forEach((field) => {
    const document = byId.get(field.envelopeDocumentId);
    if (!document) throw new ValidationError("A field points at a document that is not in this envelope.");
    if (field.page > document.pageCount) {
      throw new ValidationError("A field is on page " + field.page + ", but " + document.fileName + " has " + document.pageCount + ".");
    }
    if (!pairs.has(field.recipientId + "|" + field.envelopeDocumentId)) {
      throw new ValidationError("A field belongs to a signer who does not sign that document.");
    }
  });

  await scoped.$transaction(async (tx) => {
    await tx.esigningDocumentFieldDefinition.deleteMany({ where: { envelopeId: envelope.id } });
    if (data.fields.length > 0) {
      await tx.esigningDocumentFieldDefinition.createMany({
        data: data.fields.map((field, index) => ({
          workspaceId: ctx.workspaceId,
          envelopeId: envelope.id,
          documentId: field.envelopeDocumentId,
          recipientId: field.recipientId,
          type: field.type,
          pageNumber: field.page,
          xPercent: field.x,
          yPercent: field.y,
          widthPercent: field.width,
          heightPercent: field.height,
          required: field.required,
          label: field.label,
          sortOrder: index,
        })),
      });
    }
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
