import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { countOverdueDeadlines } from "@/server/deadlines/count-overdue-deadlines";

// One line, as in the mockup, when filings are past their due date: "N filings overdue", opening the deadlines matrix.
export async function overdueDeadlineNotices(ctx: Ctx): Promise<NotificationItem[]> {
  const count = await countOverdueDeadlines(ctx);
  if (count === 0) return [];
  return [
    {
      id: "deadlines-overdue",
      title: count + (count === 1 ? " filing overdue" : " filings overdue"),
      detail: "Open the deadlines matrix",
      href: "/deadlines",
    },
  ];
}
