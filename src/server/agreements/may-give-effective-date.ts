import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { liveAgreementEnvelopeWhere } from "./live-agreement-envelope-where";

// True when this person may put an effective date into this agreement now (give-effective-date.ts): it is a draft without one that is not out for signing, and they may edit agreements.
export async function mayGiveEffectiveDate(ctx: Ctx, agreementId: string): Promise<boolean> {
  if (ctx.actor === "agent" || !(await hasPermission(ctx, "billing", "update"))) return false;
  const db = getScopedDb(ctx);
  const agreement = await db.serviceAgreement.findFirst({ where: { id: agreementId, status: "DRAFT", effectiveDate: null }, select: { generatedDocumentId: true } });
  if (!agreement) return false;
  return (await db.esigningEnvelopeDocument.findFirst({ where: { generatedDocumentId: agreement.generatedDocumentId, envelope: liveAgreementEnvelopeWhere() }, select: { id: true } })) === null;
}
