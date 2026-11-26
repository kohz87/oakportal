import type { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { CompanyPeriodFacts, FinancialPeriodFact } from "@/lib/deadlines/periods/period-types";

type ScopedDb = ReturnType<typeof getScopedDb>;

// Company facts the period planner needs: incorporation date, FYE day and month, and the confirmed financial periods.
// incorporationDate is a stored date (UTC midnight). Confirmed period dates are UTC-midnight @db.Date values.
export async function loadCompanyPeriodFacts(scoped: ScopedDb, companyId: string): Promise<CompanyPeriodFacts> {
  const company = await scoped.company.findFirst({
    where: { id: companyId },
    select: { incorporationDate: true, financialYearEndDay: true, financialYearEndMonth: true },
  });
  if (!company) throw new NotFoundError("Company not found");
  const rows = await scoped.companyFinancialPeriod.findMany({
    where: { companyId },
    orderBy: [{ periodEnd: "asc" }],
    select: { id: true, periodStart: true, periodEnd: true, yearsOfAssessment: true },
  });
  const confirmedPeriods: FinancialPeriodFact[] = rows.map((row) => ({
    id: row.id,
    start: storedDayKey(row.periodStart),
    end: storedDayKey(row.periodEnd),
    yearsOfAssessment: row.yearsOfAssessment,
    source: "CONFIRMED",
  }));
  return {
    financialYearEndMonth: company.financialYearEndMonth,
    financialYearEndDay: company.financialYearEndDay,
    incorporationDate: company.incorporationDate ? storedDayKey(company.incorporationDate) : null,
    confirmedPeriods,
  };
}
