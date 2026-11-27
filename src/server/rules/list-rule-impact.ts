import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadRule } from "./load-rule";
import { ruleIdSchema } from "./schemas";

export const RULE_IMPACT_CAP = 100;

// The open deadlines a change to this rule would recalculate when published (Preview impact), earliest due first, with the
// count of deadlines already filed, waived or cancelled, which never change. Nothing is written.
export async function listRuleImpact(ctx: Ctx, input: unknown) {
  const { ruleId } = parseOrThrow(ruleIdSchema, input);
  await requirePermission(ctx, "rules", "read");
  await requirePermission(ctx, "deadlines", "read");
  const rule = await loadRule(ctx, ruleId);
  const scoped = getScopedDb(ctx);
  const where = { cycle: { ruleId: rule.id } };
  const [open, openCount, closedCount] = await Promise.all([
    scoped.deadlineOccurrence.findMany({
      where: { ...where, status: "OPEN" as const },
      orderBy: [{ operativeDueDate: "asc" as const }, { id: "asc" as const }],
      take: RULE_IMPACT_CAP,
      select: { id: true, companyId: true, operativeDueDate: true, yearOfAssessment: true, obligationPeriodKey: true, filingStatusUnconfirmed: true },
    }),
    scoped.deadlineOccurrence.count({ where: { ...where, status: "OPEN" } }),
    scoped.deadlineOccurrence.count({ where: { ...where, status: { not: "OPEN" } } }),
  ]);
  const companies = await scoped.company.findMany({
    where: { id: { in: [...new Set(open.map((row) => row.companyId))] } },
    select: { id: true, name: true },
  });
  const names = new Map(companies.map((company) => [company.id, company.name]));
  return {
    rule: { id: rule.id, code: rule.code, name: rule.name },
    openCount,
    closedCount,
    rows: open.map((row) => ({
      id: row.id,
      companyName: names.get(row.companyId) ?? "Company",
      periodKey: row.obligationPeriodKey,
      yearOfAssessment: row.yearOfAssessment,
      dueDay: storedDayKey(row.operativeDueDate),
      unconfirmed: row.filingStatusUnconfirmed,
    })),
  };
}
