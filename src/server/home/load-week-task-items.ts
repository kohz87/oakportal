import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { CLOSED_TASK_STATUSES } from "./closed-task-statuses";
import { emptySection } from "./empty-section";
import type { HomeClock } from "./home-clock";
import { WEEK_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";

// My open tasks due from today to the Sunday of this week.
export async function loadWeekTaskItems(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<SectionResult> {
  const userId = ctx.userId;
  if (userId === null || !(await hasPermission(ctx, "tasks", "read"))) return emptySection();
  const where = {
    ownerId: userId,
    ...(companyId ? { companyId } : {}),
    deletedAt: null,
    ...ACTIVE_COMPANY,
    status: { notIn: [...CLOSED_TASK_STATUSES] },
    dueDate: { gte: clock.week.gte, lte: clock.week.lte },
  };
  const scoped = getScopedDb(ctx);
  const [count, rows] = await Promise.all([
    scoped.task.count({ where }),
    scoped.task.findMany({
      where,
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
      take: WEEK_ROW_LIMIT,
      select: { id: true, title: true, companyId: true, dueDate: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count,
    items: rows.flatMap((row) => {
      if (row.dueDate === null) return [];
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return [
        {
          id: "week-task-" + row.id,
          source: "week-task" as const,
          title: row.title,
          context: companyName ?? "Internal",
          href: "/tasks/" + row.id,
          tone: "blue" as const,
          companyId: row.companyId,
          companyName,
          dayKey: storedDayKey(row.dueDate),
          pill: null,
          scoreDrafted: false,
        },
      ];
    }),
  };
}
