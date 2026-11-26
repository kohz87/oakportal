import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatDate } from "@/lib/time/format";
import { buildTaskWhere } from "@/server/tasks/build-task-where";
import { NOTIFICATION_SOURCE_CAP } from "./notification-cap";

// Open tasks assigned to this person that are past their due date, oldest due date first.
export async function overdueTaskNotices(ctx: Ctx): Promise<NotificationItem[]> {
  if (ctx.userId === null) return [];
  await requirePermission(ctx, "tasks", "read");
  const rows = await getScopedDb(ctx).task.findMany({
    where: buildTaskWhere({ quick: "overdue", ownerId: ctx.userId }, new Date(), ctx.userId),
    orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    take: NOTIFICATION_SOURCE_CAP,
    select: { id: true, title: true, dueDate: true },
  });
  return rows.map((row) => ({
    id: "task-" + row.id,
    title: "Overdue: " + row.title,
    detail: row.dueDate ? "Due " + formatDate(row.dueDate) : undefined,
    href: "/tasks/" + row.id,
  }));
}
