import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { sgToday } from "@/lib/deadlines/sg-today";
import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { asRecord } from "./as-record";
import { buildCyclePeriods } from "./build-cycle-periods";
import { buildCyclePlan } from "./build-cycle-plan";
import { generateCyclesSchema } from "./schemas";
import { loadBusinessHolidays } from "./load-business-holidays";
import { loadRuleCatalog } from "./load-rule-catalog";
import { proposeServiceChange } from "./propose-service-change";
import { writeCyclePlan } from "./write-cycle-plan";

const HORIZON_MONTHS = 18;

// Creates cycles and deadlines for a service from its start to 18 months ahead (or its end date).
// Idempotent. Persons need deadlines create; the system path (jobs) skips the permission check.
export async function generateServiceCycles(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(generateCyclesSchema, input);
  if (ctx.actor !== "system") await requirePermission(ctx, "deadlines", "create");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  const horizon = addMonthsUtc(sgToday(), HORIZON_MONTHS);
  const windowEnd = service.endDate && service.endDate < horizon ? service.endDate : horizon;

  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      { operation: "GENERATE_CYCLES", clientServiceId: service.id },
      "Drafted by " + (ctx.actorName ?? "agent") + ": generate cycles for " + service.serviceName,
    );
  }

  const company = await scoped.company.findFirst({
    where: { id: service.companyId },
    select: { financialYearEndDay: true, financialYearEndMonth: true, incorporationDate: true },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const rules = await scoped.clientServiceDeadlineRule.findMany({
    where: { clientServiceId: service.id, enabled: true, applicabilityState: "APPLICABLE" },
    select: { ruleId: true, parameterValues: true },
  });
  const [catalog, calendar] = await Promise.all([loadRuleCatalog(scoped, rules.map((r) => r.ruleId)), loadBusinessHolidays(ctx)]);
  const periods = buildCyclePeriods({ cadence: service.serviceCadence, startDate: service.startDate, horizonEnd: windowEnd });
  const plan = buildCyclePlan({
    periods,
    rules: rules.map((r) => ({ ruleId: r.ruleId, parameterValues: asRecord(r.parameterValues) })),
    catalog,
    company,
    holidays: calendar.holidays,
  });
  return writeCyclePlan(ctx, {
    clientServiceId: service.id,
    companyId: service.companyId,
    calendarId: calendar.calendarId,
    calendarRevision: calendar.revision,
    plan,
  });
}
