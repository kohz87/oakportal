import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { effectiveEnvelopeStatus } from "@/server/esigning/effective-envelope-status";

export type AgreementEnvelopeView = {
  id: string;
  title: string;
  status: string;
  completedAt: string | null;
  signers: { name: string; status: string }[];
};

// The newest live envelope that carries the agreement's letter, with its signers. Null when none has been prepared, and null
// without e-signing read (the envelope title, status and signer names are e-signing data, not billing data).
export async function loadAgreementEnvelope(ctx: Ctx, generatedDocumentId: string): Promise<AgreementEnvelopeView | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { generatedDocumentId, envelope: { deletedAt: null } },
    select: { envelopeId: true },
  });
  if (documents.length === 0) return null;
  const envelopes = await scoped.esigningEnvelope.findMany({
    where: { id: { in: documents.map((doc) => doc.envelopeId) } },
    select: { id: true, title: true, status: true, expiresAt: true, completedAt: true, createdAt: true },
  });
  const envelope = envelopes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  if (!envelope) return null;
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, removedAt: null, type: "SIGNER" },
    select: { name: true, status: true },
    orderBy: [{ signingOrder: "asc" }, { id: "asc" }],
  });
  return {
    id: envelope.id,
    title: envelope.title,
    status: effectiveEnvelopeStatus(envelope, new Date()),
    completedAt: envelope.completedAt?.toISOString() ?? null,
    signers,
  };
}
