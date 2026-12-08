import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { codeLabel } from "@/lib/labels/code-label";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { CLOSED_TASK_STATUSES } from "@/server/home/closed-task-statuses";
import type { CalendarEntry } from "./calendar-types";

// Every open task with a due date from `from` to `to` (stored days, both included): not completed or cancelled, not in the bin, and not a task of a
// removed company (the same rule as the task list). A task with no company keeps its title alone.
export async function loadTaskEntries(ctx: Ctx, from: Date, to: Date): Promise<CalendarEntry[]> {
  const scoped = getScopedDb(ctx);
  const tasks = await scoped.task.findMany({
    where: {
      deletedAt: null,
      status: { notIn: [...CLOSED_TASK_STATUSES] },
      dueDate: { gte: from, lte: to },
      OR: [{ companyId: null }, { company: { deletedAt: null } }],
    },
    select: { id: true, title: true, status: true, dueDate: true, companyId: true, ownerId: true },
    orderBy: [{ dueDate: "asc" }, { id: "asc" }],
  });
  const companyIds = [...new Set(tasks.flatMap((task) => (task.companyId ? [task.companyId] : [])))];
  const companies = companyIds.length > 0 ? await scoped.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }) : [];
  const companyName = new Map(companies.map((company) => [company.id, company.name]));
  const owners = await loadUserNames(ctx, tasks.flatMap((task) => (task.ownerId ? [task.ownerId] : [])));
  return tasks.flatMap((task) =>
    task.dueDate
      ? [
          {
            kind: "TASK" as const,
            sourceId: task.id,
            title: task.title,
            companyName: task.companyId ? (companyName.get(task.companyId) ?? null) : null,
            dayKey: storedDayKey(task.dueDate),
            responsible: task.ownerId ? (owners.get(task.ownerId) ?? null) : null,
            statusText: codeLabel(task.status),
            link: "/tasks/" + task.id,
          },
        ]
      : [],
  );
}
