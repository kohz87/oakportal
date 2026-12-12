import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { assembleDeadlineRows } from "@/server/deadlines/assemble-deadline-rows";
import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { overdueDeadlineHref } from "@/lib/links/overdue-deadline-href";
import { dayKeyDifference } from "./day-key-difference";
import { emptySection } from "./empty-section";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { HomeClock } from "./home-clock";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { lateText } from "./late-text";

// Open deadlines due before today, most overdue first.
export async function loadOverdueDeadlineItems(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "deadlines", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { status: "OPEN" as const, operativeDueDate: { lt: clock.today }, company: { deletedAt: null }, ...(companyId ? { companyId } : {}) };
  const [count, found] = await Promise.all([
    scoped.deadlineOccurrence.count({ where }),
    scoped.deadlineOccurrence.findMany({
      where,
      orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
    }),
  ]);
  const rows = await assembleDeadlineRows(ctx, scoped, found, clock.todayKey);
  return {
    count,
    items: rows.map((row) => {
      const days = dayKeyDifference(row.dueDay, clock.todayKey);
      return {
        id: "deadline-" + row.id,
        source: "overdue-deadline" as const,
        title: (row.companyName ?? "Client") + " · " + (row.ruleName ?? "Deadline"),
        context: (row.serviceName ?? "Filing") + " · was due " + formatDayKey(row.dueDay),
        href: overdueDeadlineHref(row.id),
        tone: "red" as const,
        companyId: row.companyId,
        companyName: row.companyName,
        dayKey: row.dueDay,
        pill: "Start here · " + lateText(days),
        scoreDrafted: false,
        nextAction: deadlineNextAction(row),
        filing: { rule: row.ruleName ?? "Deadline", periodKey: row.periodKey, ruleCode: row.ruleCode },
      };
    }),
  };
}
