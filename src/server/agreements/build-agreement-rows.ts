import type { ServiceAgreement } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { agreementEffectiveDay } from "./agreement-effective-day";
import { agreementRenewalDate } from "./agreement-renewal-date";
import type { AgreementListRow } from "./agreement-list-row";

// The list rows for these agreements, in the order given: the company name, letter title and service count come from three small reads.
export async function buildAgreementRows(ctx: Ctx, agreements: ServiceAgreement[]): Promise<AgreementListRow[]> {
  if (agreements.length === 0) return [];
  const scoped = getScopedDb(ctx);
  const [companyRows, documents, items] = await Promise.all([
    scoped.company.findMany({ where: { id: { in: agreements.map((agreement) => agreement.primaryCompanyId) } }, select: { id: true, name: true } }),
    scoped.generatedDocument.findMany({ where: { id: { in: agreements.map((agreement) => agreement.generatedDocumentId) } }, select: { id: true, title: true } }),
    scoped.serviceAgreementItem.findMany({ where: { agreementId: { in: agreements.map((agreement) => agreement.id) } }, select: { agreementId: true } }),
  ]);
  const companies = new Map(companyRows.map((company) => [company.id, company.name]));
  const titles = new Map(documents.map((doc) => [doc.id, doc.title]));
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.agreementId, (counts.get(item.agreementId) ?? 0) + 1);
  return agreements.map((agreement) => {
    const effectiveDate = agreementEffectiveDay(agreement);
    return {
      id: agreement.id,
      status: agreement.status,
      companyId: agreement.primaryCompanyId,
      companyName: companies.get(agreement.primaryCompanyId) ?? "",
      title: titles.get(agreement.generatedDocumentId) ?? "Engagement letter",
      agreementDate: storedDayKey(agreement.agreementDate),
      effectiveDate,
      termMonths: agreement.termMonths,
      renewalDate: agreement.status === "EFFECTIVE" ? agreementRenewalDate(effectiveDate, agreement.termMonths) : null,
      itemCount: counts.get(agreement.id) ?? 0,
      activatedAt: agreement.activatedAt?.toISOString() ?? null,
    };
  });
}
