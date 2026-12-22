import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface EnvelopeFacts {
  facts: Record<string, unknown>;
}

// The facts of one completed envelope: "envelope.id", "envelope.companyId" and "envelope.templateIds" (the templates of its generated documents).
// Null when the envelope is gone.
export async function loadEnvelopeFacts(ctx: Ctx, envelopeId: string): Promise<EnvelopeFacts | null> {
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { id: true, companyId: true } });
  if (!envelope) return null;
  const documents = await scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { generatedDocumentId: true } });
  // Two queries: the scoped client refuses relation selects.
  const generated = await scoped.generatedDocument.findMany({
    where: { id: { in: documents.flatMap((doc) => (doc.generatedDocumentId ? [doc.generatedDocumentId] : [])) } },
    select: { templateId: true },
  });
  const templateIds = [...new Set(generated.flatMap((doc) => (doc.templateId ? [doc.templateId] : [])))];
  return { facts: { "envelope.id": envelope.id, "envelope.companyId": envelope.companyId, "envelope.templateIds": templateIds } };
}
