import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isAgreementLetterName } from "@/server/agreements/is-agreement-letter-name";
import { openEnvelopesOf } from "../signing/open-envelopes-of";

export interface AgreementDocument {
  id: string;
  title: string;
  status: string;
  /** It is a letter of the agreement, as its own is, and no other document about it. */
  isLetter: boolean;
  /** The envelope it is in now, and where that stands. Null without one, and for somebody who may not read envelopes. */
  envelope: { id: string; where: string } | null;
}

// The documents made for an agreement in Generate documents, newest first: their batch notes which one was chosen for them. Empty for somebody who may not read documents.
export async function listAgreementDocuments(ctx: Ctx, agreementId: string): Promise<AgreementDocument[]> {
  if (!(await hasPermission(ctx, "generation", "read"))) return [];
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { status: "GENERATED", configuration: { path: ["agreementId"], equals: agreementId } }, select: { generatedDocumentId: true } });
  const agreement = items.length > 0 ? await db.serviceAgreement.findFirst({ where: { id: agreementId }, select: { generatedDocumentId: true } }) : null;
  if (!agreement) return [];
  const own = await db.generatedDocument.findFirst({ where: { id: agreement.generatedDocumentId }, select: { templateId: true } });
  const documents = await db.generatedDocument.findMany({
    where: { id: { in: items.map((item) => item.generatedDocumentId), not: agreement.generatedDocumentId }, deletedAt: null, status: { not: "ARCHIVED" } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, title: true, status: true, templateId: true },
  });
  const templates = await db.documentTemplate.findMany({ where: { id: { in: documents.flatMap(({ templateId }) => templateId ?? []) } }, select: { id: true, name: true, category: true } });
  const open = (await hasPermission(ctx, "esigning", "read")) ? await openEnvelopesOf(ctx, documents.map(({ id }) => id)) : new Map<string, { envelopeId: string }>();
  const envelopes = await db.esigningEnvelope.findMany({ where: { id: { in: [...open.values()].map(({ envelopeId }) => envelopeId) } }, select: { id: true, status: true } });
  return documents.map(({ id, title, status, templateId }) => {
    const template = templates.find((one) => one.id === templateId);
    const envelope = envelopes.find((one) => one.id === open.get(id)?.envelopeId);
    const where = envelope?.status === "DRAFT" ? "In a draft envelope" : envelope?.status === "COMPLETED" ? "Signed" : "Out for signing";
    return { id, title, status, isLetter: (templateId !== null && templateId === own?.templateId) || (template !== undefined && isAgreementLetterName(template)), envelope: envelope ? { id: envelope.id, where } : null };
  });
}
