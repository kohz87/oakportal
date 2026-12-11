import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";

export type CompanyAgreementRow = {
  id: string;
  status: "DRAFT" | "EFFECTIVE" | "CANCELLED";
  agreementDate: string;
  termMonths: number;
  title: string;
  itemCount: number;
  activatedAt: string | null;
};

// Agreements where the company is the primary one or one of the companies covered, newest first.
export async function listCompanyAgreements(ctx: Ctx, companyId: string): Promise<CompanyAgreementRow[]> {
  await requirePermission(ctx, "billing", "read");
  const scoped = getScopedDb(ctx);
  const agreements = await scoped.serviceAgreement.findMany({
    where: { OR: [{ primaryCompanyId: companyId }, { entities: { some: { companyId } } }] },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });
  if (agreements.length === 0) return [];
  const ids = agreements.map((agreement) => agreement.id);
  const [documents, items] = await Promise.all([
    scoped.generatedDocument.findMany({
      where: { id: { in: agreements.map((agreement) => agreement.generatedDocumentId) } },
      select: { id: true, title: true },
    }),
    scoped.serviceAgreementItem.findMany({ where: { agreementId: { in: ids } }, select: { agreementId: true } }),
  ]);
  const titles = new Map(documents.map((doc) => [doc.id, doc.title]));
  return agreements.map((agreement) => ({
    id: agreement.id,
    status: agreement.status,
    agreementDate: storedDayKey(agreement.agreementDate),
    termMonths: agreement.termMonths,
    title: titles.get(agreement.generatedDocumentId) ?? "Engagement letter",
    itemCount: items.filter((item) => item.agreementId === agreement.id).length,
    activatedAt: agreement.activatedAt?.toISOString() ?? null,
  }));
}
