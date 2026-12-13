import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";

// Takes one signer's fields off one document and saves the rest, so that signer does not sign it (who signs what follows from the fields).
export async function keepFieldsOff(ctx: Ctx, envelopeId: string, recipientId: string, envelopeDocumentId: string): Promise<void> {
  const placed = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
  await setEnvelopeFields(ctx, {
    envelopeId,
    fields: placed
      .filter((field) => !(field.recipientId === recipientId && field.documentId === envelopeDocumentId))
      .map((field) => ({
        envelopeDocumentId: field.documentId,
        recipientId: field.recipientId,
        type: field.type,
        page: field.pageNumber,
        x: field.xPercent,
        y: field.yPercent,
        width: field.widthPercent,
        height: field.heightPercent,
        required: field.required,
        label: field.label ?? undefined,
      })),
  });
}
