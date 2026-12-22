import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { liveCompanyId } from "../records/live-company-id";

// The company a run's subject belongs to, or null when there is none or it is in the recycle bin. A response, signing and document each
// carry their company; a company-created subject is the company itself.
export async function resolveSubjectCompany(ctx: Ctx, subject: { id: string; trigger: string }): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  let companyId: string | null = null;
  if (subject.trigger === "FORM_SUBMITTED") {
    companyId = (await scoped.formSubmission.findFirst({ where: { id: subject.id, deletedAt: null }, select: { companyId: true } }))?.companyId ?? null;
  } else if (subject.trigger === "ENVELOPE_COMPLETED") {
    companyId = (await scoped.esigningEnvelope.findFirst({ where: { id: subject.id }, select: { companyId: true } }))?.companyId ?? null;
  } else if (subject.trigger === "DOCUMENT_FINALISED") {
    companyId = (await scoped.generatedDocument.findFirst({ where: { id: subject.id, deletedAt: null }, select: { companyId: true } }))?.companyId ?? null;
  } else if (subject.trigger === "COMPANY_CREATED") {
    companyId = subject.id;
  }
  return companyId ? liveCompanyId(ctx, companyId) : null;
}
