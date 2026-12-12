import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { FINAL_VALUE_WHERE } from "./draft-value-where";

// Everything the completion pipeline needs, read through the system ctx of the envelope's workspace.
export async function loadCompletionBundle(ctx: Ctx, envelopeId: string) {
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId } });
  if (!envelope) throw new NotFoundError("Envelope not found");
  const [company, documents, recipients, recipientDocuments, fieldDefinitions, values, events] = await Promise.all([
    envelope.companyId ? scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true } }) : null,
    scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } }),
    scoped.esigningEnvelopeRecipient.findMany({ where: { envelopeId }, orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }] }),
    scoped.esigningRecipientDocument.findMany({ where: { envelopeId }, select: { recipientId: true, documentId: true } }),
    scoped.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } }),
    scoped.esigningDocumentFieldValue.findMany({ where: { recipient: { envelopeId, ...FINAL_VALUE_WHERE.recipient } } }),
    scoped.esigningEnvelopeEvent.findMany({ where: { envelopeId }, orderBy: { createdAt: "asc" } }),
  ]);
  return { envelope, companyName: company?.name ?? null, documents, recipients, recipientDocuments, fieldDefinitions, values, events };
}

export type CompletionBundle = Awaited<ReturnType<typeof loadCompletionBundle>>;
