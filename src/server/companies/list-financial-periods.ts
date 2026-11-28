import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { planFinancialPeriods } from "@/lib/deadlines/periods/plan-financial-periods";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompanyPeriodFacts } from "@/server/client-services/load-company-period-facts";
import { listFinancialPeriodsSchema } from "./schemas";

export type FinancialPeriodRow = {
  id: string | null;
  start: string;
  end: string;
  source: "CONFIRMED" | "DERIVED";
  // Written automatically when the year end changed (never confirmed by a person).
  kept: boolean;
  imported: boolean;
  needsReview: boolean;
  reasons: string[];
  notes: string | null;
};

// The company's financial periods from three years back to 18 months ahead: stored (confirmed, imported or kept) ones
// and the ones derived from the year end, newest first.
export async function listFinancialPeriods(ctx: Ctx, input: unknown): Promise<{ periods: FinancialPeriodRow[]; missingFinancialYearEnd: boolean }> {
  const { companyId } = parseOrThrow(listFinancialPeriodsSchema, input);
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const today = sgToday();
  const facts = await loadCompanyPeriodFacts(scoped, companyId);
  const plan = planFinancialPeriods(facts, storedDayKey(addMonthsUtc(today, -36)), storedDayKey(addMonthsUtc(today, 18)));
  const stored = await scoped.companyFinancialPeriod.findMany({ where: { companyId } });
  const byId = new Map(stored.map((row) => [row.id, row] as const));
  const periods = plan.periods.map((p): FinancialPeriodRow => {
    const row = p.id ? byId.get(p.id) : undefined;
    return {
      id: p.id ?? null,
      start: p.start,
      end: p.end,
      source: p.source,
      kept: row !== undefined && row.provenance === "CONFIRMED" && row.confirmedAt === null,
      imported: row?.provenance === "IMPORTED",
      needsReview: p.reviewReasons.some((r) => r === "FIRST_FINANCIAL_PERIOD_UNCONFIRMED" || r === "FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE"),
      reasons: p.reviewReasons,
      notes: row?.notes ?? null,
    };
  });
  periods.sort((a, b) => (a.end < b.end ? 1 : a.end > b.end ? -1 : 0));
  return { periods, missingFinancialYearEnd: plan.missingFinancialYearEnd };
}
