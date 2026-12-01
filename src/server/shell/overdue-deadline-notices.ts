import { overdueDeadlinesHref } from "@/lib/links/overdue-deadlines-href";
import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";

// One line, as in the mockup, when filings are past their due date: "N filings overdue", opening the deadlines list filtered to the overdue ones.
export async function overdueDeadlineNotices(ctx: Ctx): Promise<NotificationItem[]> {
  const count = await countOverdueDeadlines(ctx);
  if (count === 0) return [];
  return [
    {
      id: "deadlines-overdue",
      title: count + (count === 1 ? " filing overdue" : " filings overdue"),
      detail: "Show the overdue deadlines",
      href: overdueDeadlinesHref(),
    },
  ];
}
