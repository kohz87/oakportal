import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { escapeLike } from "@/lib/db/escape-like";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { agreementEffectiveDay } from "./agreement-effective-day";
import { agreementRenewalDate } from "./agreement-renewal-date";
import { agreementStatusWhere, type AgreementStatusFilter } from "./agreement-status-where";
import { findRenewingAgreementIds } from "./find-renewing-agreement-ids";
import type { AgreementListRow } from "./agreement-list-row";

export const AGREEMENTS_LIST_LIMIT = 500;

// Every service agreement in the workspace, newest first, for Money > Agreements. The search matches the company's name or the letter's title;
// companyId narrows to the agreements where that company is the primary one or covered. status and renewing (effective, renewing within
// 60 days) narrow in the query too, so the row cap counts only matching agreements.
export async function listAgreements(
  ctx: Ctx,
  input: { q?: string; companyId?: string; status?: AgreementStatusFilter; renewing?: boolean } = {},
): Promise<AgreementListRow[]> {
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
  const searchWhere = needle
    ? { OR: [{ primaryCompanyId: { in: matchingCompanies.map((company) => company.id) } }, { generatedDocumentId: { in: matchingDocuments.map((doc) => doc.id) } }] }
    : {};
  const companyWhere = input.companyId ? { OR: [{ primaryCompanyId: input.companyId }, { entities: { some: { companyId: input.companyId } } }] } : {};
  const statusWhere = input.status ? agreementStatusWhere(input.status) : {};
  const renewingWhere = input.renewing
    ? { id: { in: await findRenewingAgreementIds(ctx, { AND: [searchWhere, companyWhere] }, singaporeDayKey(new Date())) } }
    : {};
  const found = await scoped.serviceAgreement.findMany({
    where: { AND: [searchWhere, companyWhere, statusWhere, renewingWhere] },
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
