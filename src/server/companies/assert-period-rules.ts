import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { spansOverlap } from "@/lib/deadlines/periods/spans-overlap";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { formatDayKey } from "@/lib/time/format-day-key";

// The rules every stored period follows: order, 18-month cap, not before incorporation, no overlap with another stored period (one
// ending on the same day is the same period, so it is not "another"). Throws ValidationError or ConflictError.
export async function assertPeriodRules(
  tx: ScopedTx,
  company: { id: string; incorporationDate: Date | null },
  data: { periodStart: string; periodEnd: string },
  ignoreId?: string,
): Promise<void> {
  const start = dayKeyToDbDate(data.periodStart);
  const end = dayKeyToDbDate(data.periodEnd);
  if (data.periodStart > data.periodEnd) {
    throw new ValidationError("The period must end after it starts.", { periodEnd: ["The period must end after it starts."] });
  }
  if (data.periodEnd > shiftDayKey(storedDayKey(addMonthsUtc(start, 18)), -1)) {
    throw new ValidationError("A financial period cannot be longer than 18 months.", { periodEnd: ["A financial period cannot be longer than 18 months."] });
  }
  if (company.incorporationDate && start < company.incorporationDate) {
    throw new ValidationError("The period cannot start before the company was incorporated.", { periodStart: ["The period cannot start before the company was incorporated."] });
  }
  const others = await tx.companyFinancialPeriod.findMany({ where: { companyId: company.id, periodEnd: { not: end }, ...(ignoreId ? { id: { not: ignoreId } } : {}) } });
  for (const other of others) {
    const span = { start: storedDayKey(other.periodStart), end: storedDayKey(other.periodEnd) };
    if (spansOverlap({ start: data.periodStart, end: data.periodEnd }, span)) {
      throw new ConflictError("This period overlaps the confirmed period " + formatDayKey(span.start) + " to " + formatDayKey(span.end) + ".");
    }
  }
}
