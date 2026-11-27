import type { Ctx } from "@/lib/ctx/types";
import { foldFormCItems } from "./fold-form-c-items";
import { groupItemsByDay, type DayGroup } from "./group-items-by-day";
import type { HomeClock } from "./home-clock";
import { loadWeekDeadlineItems } from "./load-week-deadline-items";
import { loadWeekTaskItems } from "./load-week-task-items";
import { myCompanyIds } from "./my-company-ids";
import { softSection } from "./soft-section";

export interface DueThisWeek {
  // Every deadline and task due this week, not only the rows loaded.
  count: number;
  groups: DayGroup[];
}

// Deadlines (for my companies, or all when I have none assigned) and my tasks, grouped by day.
export async function listDueThisWeek(ctx: Ctx, clock: HomeClock, companyId?: string): Promise<DueThisWeek> {
  const assigned = await myCompanyIds(ctx);
  // A picked company narrows the assigned set; one the person is not assigned to shows nothing.
  const companyIds = companyId ? (assigned === null || assigned.includes(companyId) ? [companyId] : []) : assigned;
  const [deadlines, tasks] = await Promise.all([
    softSection("week-deadlines", () => loadWeekDeadlineItems(ctx, clock, companyIds)),
    softSection("week-tasks", () => loadWeekTaskItems(ctx, clock, companyId)),
  ]);
  return {
    count: deadlines.count + tasks.count,
    groups: groupItemsByDay(foldFormCItems([...deadlines.items, ...tasks.items])),
  };
}
