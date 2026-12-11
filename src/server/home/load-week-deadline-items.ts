import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { assembleDeadlineRows } from "@/server/deadlines/assemble-deadline-rows";
import { openDeadlineHref } from "@/lib/links/open-deadline-href";
import { emptySection } from "./empty-section";
import type { HomeClock } from "./home-clock";
import { WEEK_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";

// Open deadlines due from today to the Sunday of this week. With company assignments, only those companies.
export async function loadWeekDeadlineItems(
  ctx: Ctx,
  clock: HomeClock,
  companyIds: readonly string[] | null,
): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "deadlines", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = {
    status: "OPEN" as const,
    operativeDueDate: { gte: clock.week.gte, lte: clock.week.lte },
    company: { deletedAt: null },
    ...(companyIds ? { companyId: { in: [...companyIds] } } : {}),
  };
  const [count, found] = await Promise.all([
    scoped.deadlineOccurrence.count({ where }),
    scoped.deadlineOccurrence.findMany({
      where,
      orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
      take: WEEK_ROW_LIMIT,
    }),
  ]);
  const rows = await assembleDeadlineRows(ctx, scoped, found, clock.todayKey);
  return {
    count,
    items: rows.map((row) => ({
      id: "week-deadline-" + row.id,
      source: "week-deadline" as const,
      title: (row.companyName ?? "Client") + " · " + (row.ruleName ?? "Deadline"),
      context: row.serviceName ?? "Filing",
      href: openDeadlineHref(row.id),
      tone: "blue" as const,
      companyId: row.companyId,
      companyName: row.companyName,
      dayKey: row.dueDay,
      pill: null,
      scoreDrafted: false,
      filing: { rule: row.ruleName ?? "Deadline", periodKey: row.periodKey, ruleCode: row.ruleCode },
    })),
  };
}
