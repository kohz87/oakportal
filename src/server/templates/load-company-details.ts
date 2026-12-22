import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { planFinancialPeriods } from "@/lib/deadlines/periods/plan-financial-periods";
import { sgToday } from "@/lib/deadlines/sg-today";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { CompanyDetailSnapshot } from "@/lib/templates/build-template-data-types";
import { loadCompanyPeriodFacts } from "@/server/client-services/load-company-period-facts";

// The record details a template can print beyond the profile basics: GST, activities (worded "code | description", as Word templates print
// them), auditor, share classes (treasury shares left out), directors' fees by year, and the last financial year end that has passed.
export async function loadCompanyDetails(ctx: Ctx, companyId: string): Promise<CompanyDetailSnapshot> {
  const db = getScopedDb(ctx);
  const activity = (code: string | null | undefined, description: string | null | undefined) => [code?.trim(), description?.trim()].filter(Boolean).join(" | ") || null;
  const [company, auditor, capital, fees, facts] = await Promise.all([
    db.company.findFirst({
      where: { id: companyId },
      select: { gstRegistrationNumber: true, gstRegistrationDate: true, primarySsicCode: true, primarySsicDescription: true, secondarySsicCode: true, secondarySsicDescription: true },
    }),
    db.companyAuditor.findFirst({ where: { companyId }, select: { name: true, address: true } }),
    db.shareCapital.findMany({
      where: { companyId, isTreasury: false },
      orderBy: [{ shareClass: "asc" }, { currency: "asc" }, { id: "asc" }],
      select: { shareClass: true, numberOfShares: true, totalValueCents: true, currency: true },
    }),
    db.companyDirectorFee.findMany({ where: { companyId }, select: { financialYearEnd: true, amountCents: true, currency: true } }),
    loadCompanyPeriodFacts(db, companyId),
  ]);
  const today = sgToday();
  // A period can be longer than a year (up to 18 months), so three years always hold the last one that ended.
  const ended = planFinancialPeriods(facts, storedDayKey(addMonthsUtc(today, -36)), storedDayKey(today)).periods.map((period) => period.end).sort();
  return {
    gstNumber: company?.gstRegistrationNumber?.trim() || null,
    gstRegistrationDate: company?.gstRegistrationDate ?? null,
    primaryActivity: activity(company?.primarySsicCode, company?.primarySsicDescription),
    secondaryActivity: activity(company?.secondarySsicCode, company?.secondarySsicDescription),
    auditorName: auditor?.name.trim() || null,
    auditorAddress: auditor?.address?.trim() || null,
    shareClasses: capital.map((line) => ({ shareClass: line.shareClass, shares: line.numberOfShares, cents: Number(line.totalValueCents), currency: line.currency })),
    directorsFees: fees.map((entry) => ({ yearEnd: storedDayKey(entry.financialYearEnd), cents: Number(entry.amountCents), currency: entry.currency })),
    latestYearEnd: ended.at(-1) ?? null,
  };
}
