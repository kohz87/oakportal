import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { draftsWithoutSigners } from "@/server/esigning/drafts-without-signers";
import { letterAgreements } from "@/server/esigning/letter-agreements";
import { openEnvelopesOf } from "../signing/open-envelopes-of";

export interface AgreementDocument {
  id: string;
  title: string;
  status: string;
  /** When it was made. */
  madeAt: string;
  /** It was made from the template of the agreement's own letter, so it counts as its letter. Any other is only offered: its name says nothing. */
  isLetter: boolean;
  /** The envelope it is in now, where that stands, and whether it is a draft that nobody signs yet. Null without one, and for somebody who may not read envelopes. */
  envelope: { id: string; where: string; lacksSigners: boolean } | null;
  /** It was signed as the letter of the agreement, being one or chosen for it, and when (null when the day was not recorded). It did not activate the agreement. */
  signed: { at: string | null } | null;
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
    select: { id: true, title: true, status: true, templateId: true, createdAt: true },
  });
  const open = (await hasPermission(ctx, "esigning", "read")) ? await openEnvelopesOf(ctx, documents.map(({ id }) => id)) : new Map<string, { envelopeId: string }>();
  const envelopes = await db.esigningEnvelope.findMany({ where: { id: { in: [...open.values()].map(({ envelopeId }) => envelopeId) } }, select: { id: true, status: true, completedAt: true, metadata: true } });
  const unsigned = await draftsWithoutSigners(db, envelopes.map(({ id }) => id));
  return documents.map(({ id, title, status, templateId, createdAt }) => {
    const envelope = envelopes.find((one) => one.id === open.get(id)?.envelopeId);
    const where = envelope?.status === "DRAFT" ? "In a draft envelope" : envelope?.status === "COMPLETED" ? "Signed" : "Out for signing";
    const isLetter = templateId !== null && templateId === own?.templateId;
    const isSigned = envelope?.status === "COMPLETED" && (isLetter || letterAgreements(envelope.metadata)[id] === agreementId);
    return { id, title, status, madeAt: createdAt.toISOString(), isLetter, signed: isSigned ? { at: envelope.completedAt?.toISOString() ?? null } : null, envelope: envelope ? { id: envelope.id, where, lacksSigners: unsigned.includes(envelope.id) } : null };
  });
}
