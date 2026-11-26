import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { activateAgreement } from "./activate-agreement";
import { AGREEMENT_ACTIVATION_GRANTS } from "./activation-grants";

export type EnvelopeCompletedResult = { agreementId: string | null; activated: boolean };

// Hook for the e-signing completion pipeline: when an envelope that carries an agreement's letter is COMPLETED, the
// agreement is activated. Safe to call again (an effective agreement is left alone). Does nothing for other envelopes.
// Activation runs under a system ctx with only the grants it needs (AGREEMENT_ACTIVATION_GRANTS), never the caller's.
export async function onEnvelopeCompleted(ctx: Ctx, envelopeId: string): Promise<EnvelopeCompletedResult> {
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({
    where: { id: envelopeId, deletedAt: null },
    select: { status: true },
  });
  if (!envelope || envelope.status !== "COMPLETED") return { agreementId: null, activated: false };

  const documents = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId, generatedDocumentId: { not: null } },
    select: { generatedDocumentId: true },
  });
  const documentIds = documents.flatMap((doc) => (doc.generatedDocumentId ? [doc.generatedDocumentId] : []));
  if (documentIds.length === 0) return { agreementId: null, activated: false };

  const agreement = await scoped.serviceAgreement.findFirst({
    where: { generatedDocumentId: { in: documentIds } },
    select: { id: true, status: true },
  });
  if (!agreement) return { agreementId: null, activated: false };
  if (agreement.status !== "DRAFT") return { agreementId: agreement.id, activated: false };

  const system = makeSystemCtx(ctx.workspaceId, "E-signing", [...AGREEMENT_ACTIVATION_GRANTS]);
  const result = await activateAgreement(system, { agreementId: agreement.id }, "ESIGNING");
  return { agreementId: agreement.id, activated: !result.alreadyActive };
}
