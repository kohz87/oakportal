import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { sgToday } from "@/lib/deadlines/sg-today";
import { obligationBasisForExpressions } from "@/lib/deadlines/periods/obligation-basis-for-expressions";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { asRecord } from "./as-record";
import { buildCyclePlan, type CyclePlan } from "./build-cycle-plan";
import type { CyclePeriod } from "./build-cycle-periods";
import { buildRulePeriods } from "./build-rule-periods";
import { loadBusinessHolidays, type HolidayCalendar } from "./load-business-holidays";
import { loadCompanyPeriodFacts } from "./load-company-period-facts";
import { loadRuleCatalog } from "./load-rule-catalog";
import { CALCULATION_FAILED_PREFIX } from "./sync-rule-calculation-state";

const HORIZON_MONTHS = 18;

export type PlanRuleRow = { ruleId: string; parameterValues: unknown; applicabilityState: string; applicabilityReason: string | null };
export type ServicePlan = {
  service: { id: string; companyId: string };
  company: { financialYearEndDay: number | null; financialYearEndMonth: number | null; incorporationDate: Date | null };
  calendar: HolidayCalendar;
  // The rules that took part in the plan: applicable ones, plus rules an earlier run could not calculate.
  rules: PlanRuleRow[];
  planned: CyclePlan;
  // Rules that took part but have no published version: they plan nothing and would otherwise fail silently.
  unpublishedRuleIds: string[];
};

// Builds one service's cycle and deadline plan from the current company facts, calendar and rule rows. Reads only.
// Pass `draftRules` to plan with rule rows that are not saved yet (a dry run for a service that has none).
// Pass `weekendOverride` to see the dates if that calendar had other weekend days; it only matters when that calendar drives the plan.
export async function planServiceDeadlines(
  ctx: Ctx,
  clientServiceId: string,
  draftRules?: (PlanRuleRow & { enabled: boolean })[],
  weekendOverride?: { calendarId: string; weekendDays: number[] },
): Promise<ServicePlan> {
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  const company = await scoped.company.findFirst({
    where: { id: service.companyId, deletedAt: null },
    select: { financialYearEndDay: true, financialYearEndMonth: true, incorporationDate: true },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const saved = draftRules
    ? draftRules
    : await scoped.clientServiceDeadlineRule.findMany({
        where: { clientServiceId: service.id, enabled: true },
        select: { ruleId: true, parameterValues: true, applicabilityState: true, applicabilityReason: true, enabled: true },
      });
  const rules = saved.filter(
    (r) =>
      r.enabled &&
      (r.applicabilityState === "APPLICABLE" || (r.applicabilityState === "MISSING_INPUT" && (r.applicabilityReason ?? "").startsWith(CALCULATION_FAILED_PREFIX))),
  );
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
      buildRulePeriods({ basis: obligationBasisForExpressions(expressions), facts, cadence: service.serviceCadence, startDate: service.startDate, horizonEnd }),
    );
  }
  const planned = buildCyclePlan({
    periodsByRule,
    weekendDays: weekendOverride && calendar.calendarId === weekendOverride.calendarId ? weekendOverride.weekendDays : calendar.weekendDays,
    calendarRevision: calendar.revision,
    window: { start: service.startDate, end: horizonEnd },
    rules: rules.map((r) => ({ ruleId: r.ruleId, parameterValues: asRecord(r.parameterValues) })),
    catalog,
    company,
    holidays: calendar.holidays,
  });
  return {
    service: { id: service.id, companyId: service.companyId },
    company,
    calendar,
    rules,
    planned,
    unpublishedRuleIds: rules.filter((r) => !catalog.get(r.ruleId)?.version).map((r) => r.ruleId),
  };
}
