import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { excludeMatchedFromPlan } from "@/server/client-services/exclude-matched-from-plan";
import { findCompanyDeadlineMatches } from "@/server/client-services/find-company-deadline-matches";
import { loadBusinessHolidays } from "@/server/client-services/load-business-holidays";
import { planServiceDeadlines } from "@/server/client-services/plan-service-deadlines";
import { previewWeekendDaysSchema } from "./schemas";
import { countMovedDeadlines } from "./count-moved-deadlines";

// How many open deadlines would move if the weekend days of a calendar changed. Reads only: writes nothing and audits nothing.
// Plans every active service the same way reconcileWorkspaceDeadlines does, and skips a service that fails, as it does.
export async function previewWeekendDays(ctx: Ctx, input: unknown): Promise<{ moving: number }> {
  const { calendarId, weekendDays } = parseOrThrow(previewWeekendDaysSchema, input);
  await requirePermission(ctx, "calendar", "update");
  const scoped = getScopedDb(ctx);
  const calendar = await scoped.businessCalendar.findFirst({ where: { id: calendarId }, select: { id: true } });
  if (!calendar) throw new NotFoundError("Business calendar not found.");
  // Only one calendar sets deadline dates. Changing any other moves nothing, so there is nothing to plan.
  if ((await loadBusinessHolidays(ctx)).calendarId !== calendarId) return { moving: 0 };
  const services = await scoped.clientService.findMany({
    where: { status: "ACTIVE", deletedAt: null, company: { deletedAt: null } },
    select: { id: true },
  });
  let moving = 0;
  for (const service of services) {
    try {
      const plan = await planServiceDeadlines(ctx, service.id, undefined, { calendarId, weekendDays });
      const matches = await findCompanyDeadlineMatches(scoped, plan.service.companyId, plan.service.id, plan.planned);
      const planned = excludeMatchedFromPlan(
        plan.planned,
        new Set([...matches.matchedKeys, ...matches.nearMisses.map((n) => n.key)]),
      );
      moving += await countMovedDeadlines(ctx, service.id, planned);
    } catch (err) {
      logger.warn("weekend preview failed", { clientServiceId: service.id, error: errorMessage(err) });
    }
  }
  return { moving };
}
