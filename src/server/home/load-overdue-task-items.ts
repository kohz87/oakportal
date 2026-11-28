import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { dayKeyDifference } from "./day-key-difference";
import { emptySection } from "./empty-section";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { HomeClock } from "./home-clock";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { lateText } from "./late-text";
import { CLOSED_TASK_STATUSES } from "./closed-task-statuses";

// My open tasks that are due today or earlier. Today's are amber, earlier ones red.
export async function loadOverdueTaskItems(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<SectionResult> {
  const userId = ctx.userId;
  if (userId === null || !(await hasPermission(ctx, "tasks", "read"))) return emptySection();
  const where = {
    ownerId: userId,
    ...(companyId ? { companyId } : {}),
    deletedAt: null,
    ...ACTIVE_COMPANY,
    status: { notIn: [...CLOSED_TASK_STATUSES] },
    dueDate: { lte: clock.today },
  };
  const scoped = getScopedDb(ctx);
  const [count, rows] = await Promise.all([
    scoped.task.count({ where }),
    scoped.task.findMany({
      where,
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, title: true, companyId: true, dueDate: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count,
    items: rows.flatMap((row) => {
      if (row.dueDate === null) return [];
      const dayKey = storedDayKey(row.dueDate);
      const days = dayKeyDifference(dayKey, clock.todayKey);
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return [
        {
          id: "task-" + row.id,
          source: "overdue-task" as const,
          title: row.title,
          context: (companyName ?? "Internal") + " · " + (days > 0 ? "due " + formatDayKey(dayKey) : "due today"),
          href: "/tasks/" + row.id,
          tone: days > 0 ? ("red" as const) : ("amber" as const),
          companyId: row.companyId,
          companyName,
          dayKey,
          pill: "Start here · " + (days > 0 ? lateText(days) : "due today"),
          scoreDrafted: false,
        },
      ];
    }),
  };
}
