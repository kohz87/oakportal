import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { financialYearEndInYear } from "@/lib/deadlines/periods/financial-year-end-in-year";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { ConflictError, ValidationError } from "@/lib/errors";
import { formatDayKey } from "@/lib/time/format-day-key";
import { writeConfirmedPeriod } from "./write-confirmed-period";

type CompanyRow = {
  id: string;
  name: string;
  incorporationDate: Date | null;
  financialYearEndDay: number | null;
  financialYearEndMonth: number | null;
};

// Confirms the company's first financial period: from the incorporation date to the year end of the given year.
// Any refusal of the period rules is reported on the first-year field, so the form shows it beside that box.
export async function writeFirstFinancialYear(tx: ScopedTx, ctx: Ctx, company: CompanyRow, year: number): Promise<void> {
  if (!company.incorporationDate || company.financialYearEndDay === null || company.financialYearEndMonth === null) {
    const message = "Set the incorporation date and financial year end first.";
    throw new ValidationError(message, { firstFinancialYear: [message] });
  }
  const periodEnd = financialYearEndInYear(year, company.financialYearEndMonth, company.financialYearEndDay);
  const periodStart = storedDayKey(company.incorporationDate);
  try {
    // A stored period that starts later than the incorporation date and ends on or before the new end would be absorbed (or have its
    // end taken over, losing its years of assessment and notes): refuse, and point to where later periods are changed.
    const stored = await tx.companyFinancialPeriod.findMany({ where: { companyId: company.id, periodStart: { not: company.incorporationDate } } });
    const absorbed = stored.some((period) => storedDayKey(period.periodStart) > periodStart && storedDayKey(period.periodEnd) <= periodEnd);
    if (absorbed) throw new ValidationError("A later financial period is already stored. Change periods on the Services tab.");
    // Changing the year replaces the first period that is already stored (the one that starts on the incorporation date),
    // so it does not count as an overlap with itself.
    const replaced = await tx.companyFinancialPeriod.findMany({
      where: { companyId: company.id, periodStart: company.incorporationDate, periodEnd: { not: dayKeyToDbDate(periodEnd) } },
    });
    for (const old of replaced) {
      await tx.companyFinancialPeriod.delete({ where: { id: old.id } });
      await writeAudit(tx, ctx, {
        action: "FINANCIAL_PERIOD_REMOVED",
        resource: "companies",
        resourceId: company.id,
        summary:
          "Replaced the first financial period " + formatDayKey(periodStart) + " to " + formatDayKey(storedDayKey(old.periodEnd)) +
          " of " + company.name + " with one ending " + formatDayKey(periodEnd),
        before: { start: periodStart, end: storedDayKey(old.periodEnd) },
        after: { start: periodStart, end: periodEnd },
      });
    }
    await writeConfirmedPeriod(tx, ctx, company, { periodStart, periodEnd });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof ConflictError) {
      throw new ValidationError(err.message, { firstFinancialYear: [err.message] });
    }
    throw err;
  }
}
