import { z } from "zod";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { sgToday } from "@/lib/deadlines/sg-today";
import { obligationBasisForExpressions } from "@/lib/deadlines/periods/obligation-basis-for-expressions";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyCyclePlanDiff, type CyclePlanDiffCounts } from "./apply-cycle-plan-diff";
import { asRecord } from "./as-record";
import { CALCULATION_FAILED_PREFIX, syncRuleCalculationState } from "./sync-rule-calculation-state";
import { buildCyclePlan } from "./build-cycle-plan";
import type { CyclePeriod } from "./build-cycle-periods";
import { buildRulePeriods } from "./build-rule-periods";
import { loadBusinessHolidays } from "./load-business-holidays";
import { loadCompanyPeriodFacts } from "./load-company-period-facts";
import { loadRuleCatalog } from "./load-rule-catalog";

export type ReconcileResult = CyclePlanDiffCounts & { warnings: string[] };

const HORIZON_MONTHS = 18;
const reconcileInputSchema = z.object({ clientServiceId: z.string().min(1) });

// Re-plans one service's cycles and deadlines from the current company facts, calendar and rules, then applies the
// diff in one transaction. Needs deadlines:create (a system ctx needs the grant too). Agents never change deadlines.
export async function reconcileServiceDeadlines(ctx: Ctx, input: unknown): Promise<ReconcileResult> {
  const data = parseOrThrow(reconcileInputSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot reconcile deadlines directly.");
  await requirePermission(ctx, "deadlines", "create");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  const company = await scoped.company.findFirst({
    where: { id: service.companyId, deletedAt: null },
    select: { financialYearEndDay: true, financialYearEndMonth: true, incorporationDate: true },
  });
  if (!company) throw new NotFoundError("Company not found.");
  // Rules that are APPLICABLE, plus rules an earlier run could not calculate (they are retried and healed).
  const rules = await scoped.clientServiceDeadlineRule.findMany({
    where: {
      clientServiceId: service.id,
      enabled: true,
      OR: [
        { applicabilityState: "APPLICABLE" },
        { applicabilityState: "MISSING_INPUT", applicabilityReason: { startsWith: CALCULATION_FAILED_PREFIX } },
      ],
    },
    select: { ruleId: true, parameterValues: true, applicabilityState: true, applicabilityReason: true },
  });
  const [catalog, calendar, facts] = await Promise.all([
    loadRuleCatalog(scoped, rules.map((r) => r.ruleId)),
    loadBusinessHolidays(ctx),
    loadCompanyPeriodFacts(scoped, service.companyId),
  ]);
  const horizon = addMonthsUtc(sgToday(), HORIZON_MONTHS);
  const horizonEnd = service.endDate && service.endDate < horizon ? service.endDate : horizon;

  const periodsByRule = new Map<string, CyclePeriod[]>();
  for (const rule of rules) {
    const expressions = (catalog.get(rule.ruleId)?.version?.milestoneTemplates ?? []).map((t) => t.dateExpression);
    periodsByRule.set(
      rule.ruleId,
      buildRulePeriods({
        basis: obligationBasisForExpressions(expressions),
        facts,
        cadence: service.serviceCadence,
        startDate: service.startDate,
        horizonEnd,
      }),
    );
  }
  const planned = buildCyclePlan({
    periodsByRule,
    weekendDays: calendar.weekendDays,
    calendarRevision: calendar.revision,
    window: { start: service.startDate, end: horizonEnd },
    rules: rules.map((r) => ({ ruleId: r.ruleId, parameterValues: asRecord(r.parameterValues) })),
    catalog,
    company,
    holidays: calendar.holidays,
  });
  const counts = await scoped.$transaction(async (tx) => {
    const diff = await applyCyclePlanDiff(tx, ctx, {
      clientServiceId: service.id,
      companyId: service.companyId,
      calendarId: calendar.calendarId,
      calendarRevision: calendar.revision,
      planned,
      keepRuleIds: new Set(planned.failures.map((f) => f.ruleId)),
    });
    await syncRuleCalculationState(tx, ctx, service.id, rules, planned.failures);
    return diff;
  });
  return { ...counts, warnings: planned.warnings };
}
