import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The company whose folder the picker may browse. A saved envelope decides for itself (what the browser says is not used); before the first
// document there is no envelope yet, so the company the person chose in the wizard is used, after checking it is one of this workspace's.
export async function pickerCompanyId(ctx: Ctx, input: { envelopeId: string | null; companyId: string | null }): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  if (input.envelopeId) {
    const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: input.envelopeId }, select: { companyId: true } });
    if (!envelope) throw new NotFoundError("Envelope not found.");
    return envelope.companyId;
  }
  if (!input.companyId) return null;
  const company = await scoped.company.findFirst({ where: { id: input.companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
  return company.id;
}
