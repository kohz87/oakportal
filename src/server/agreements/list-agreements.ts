import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { escapeLike } from "@/lib/db/escape-like";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { agreementRenewalDate } from "./agreement-renewal-date";
import type { AgreementListRow } from "./agreement-list-row";

export const AGREEMENTS_LIST_LIMIT = 500;

// Every service agreement in the workspace, newest first, for Money > Agreements. The search matches the company's name or the letter's title.
export async function listAgreements(ctx: Ctx, input: { q?: string } = {}): Promise<AgreementListRow[]> {
  await requirePermission(ctx, "billing", "read");
  const scoped = getScopedDb(ctx);
  const text = input.q?.trim().slice(0, 200);
  const needle = text ? { contains: escapeLike(text), mode: "insensitive" as const } : null;
  const [matchingDocuments, matchingCompanies] = needle
    ? await Promise.all([
        scoped.generatedDocument.findMany({ where: { title: needle }, select: { id: true }, take: AGREEMENTS_LIST_LIMIT }),
        scoped.company.findMany({ where: { name: needle, deletedAt: null }, select: { id: true } }),
      ])
    : [[], []];
  const found = await scoped.serviceAgreement.findMany({
    where: needle
      ? { OR: [{ primaryCompanyId: { in: matchingCompanies.map((company) => company.id) } }, { generatedDocumentId: { in: matchingDocuments.map((doc) => doc.id) } }] }
      : {},
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: AGREEMENTS_LIST_LIMIT,
  });
  const companies = new Map(
    (await scoped.company.findMany({ where: { id: { in: found.map((agreement) => agreement.primaryCompanyId) }, deletedAt: null }, select: { id: true, name: true } })).map((company) => [company.id, company.name]),
  );
  // An agreement of a company that has been deleted is not listed.
  const agreements = found.filter((agreement) => companies.has(agreement.primaryCompanyId));
  if (agreements.length === 0) return [];
  const [documents, items] = await Promise.all([
    scoped.generatedDocument.findMany({ where: { id: { in: agreements.map((agreement) => agreement.generatedDocumentId) } }, select: { id: true, title: true } }),
    scoped.serviceAgreementItem.findMany({ where: { agreementId: { in: agreements.map((agreement) => agreement.id) } }, select: { agreementId: true } }),
  ]);
  const titles = new Map(documents.map((doc) => [doc.id, doc.title]));
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.agreementId, (counts.get(item.agreementId) ?? 0) + 1);
  return agreements.map((agreement) => {
    const effectiveDate = agreement.effectiveDate ? storedDayKey(agreement.effectiveDate) : null;
    return {
      id: agreement.id,
      status: agreement.status,
      companyId: agreement.primaryCompanyId,
      companyName: companies.get(agreement.primaryCompanyId) ?? "",
      title: titles.get(agreement.generatedDocumentId) ?? "Engagement letter",
      agreementDate: storedDayKey(agreement.agreementDate),
      effectiveDate,
      termMonths: agreement.termMonths,
      renewalDate: agreementRenewalDate(effectiveDate, agreement.termMonths),
      itemCount: counts.get(agreement.id) ?? 0,
    };
  });
}
