import type { Ctx } from "@/lib/ctx/types";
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
export async function listDueThisWeek(ctx: Ctx, clock: HomeClock): Promise<DueThisWeek> {
  const companyIds = await myCompanyIds(ctx);
  const [deadlines, tasks] = await Promise.all([
    softSection("week-deadlines", () => loadWeekDeadlineItems(ctx, clock, companyIds)),
    softSection("week-tasks", () => loadWeekTaskItems(ctx, clock)),
  ]);
  return {
    count: deadlines.count + tasks.count,
    groups: groupItemsByDay([...deadlines.items, ...tasks.items]),
  };
}
