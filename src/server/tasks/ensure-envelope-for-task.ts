import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";

// An envelope linked as a stage outcome must be live (not removed) in this workspace and, when the task has a company, be that
// company's. The message is bound to the record field, so a form shows it under that field.
export async function ensureEnvelopeForTask(tx: ScopedTx, envelopeId: string, taskCompanyId: string | null): Promise<void> {
  const envelope = await tx.esigningEnvelope.findFirst({ where: { id: envelopeId, deletedAt: null }, select: { companyId: true } });
  if (!envelope) throw new ValidationError("No e-signing envelope has that ID.", { recordId: ["No e-signing envelope has that ID."] });
  if (taskCompanyId && envelope.companyId !== taskCompanyId) {
    throw new ValidationError("That envelope belongs to another company.", { recordId: ["Choose one of this company's envelopes."] });
  }
}
