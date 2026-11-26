import type { BadgeMap } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { zeroOnError } from "./zero-on-error";

// Overdue counts for the dock (Work) and the Deadlines tab. A count that cannot be read, for example
// without permission, is left out, so the shell never fails because of a badge.
export async function loadDockBadges(ctx: Ctx): Promise<BadgeMap> {
  const [deadlines, tasks] = await Promise.all([
    zeroOnError(() => countOverdueDeadlines(ctx)),
    zeroOnError(async () => (await getTaskCounts(ctx)).overdue),
  ]);
  const badges: BadgeMap = {};
  if (deadlines > 0) badges.overdue = { count: deadlines, tone: "red" };
  if (deadlines + tasks > 0) badges.work = { count: deadlines + tasks, tone: "red" };
  return badges;
}
