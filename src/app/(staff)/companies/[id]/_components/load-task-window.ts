import type { Ctx } from "@/lib/ctx/types";
import { listTasks } from "@/server/tasks/list-tasks";

/** How many tasks the Tasks tab lists on a page. */
export const TASKS_PAGE_SIZE = 50;

export type TaskRows = Awaited<ReturnType<typeof listTasks>>["rows"];

// `count` tasks of one filter starting `offset` rows in. The service pages in whole pages of 50, so a window that starts part-way down a page
// reads that page and the next, and keeps only the rows asked for.
export async function loadTaskWindow(ctx: Ctx, filter: Record<string, unknown>, offset: number, count: number): Promise<TaskRows> {
  const rows: TaskRows = [];
  const firstPage = Math.floor(offset / TASKS_PAGE_SIZE) + 1;
  for (let page = firstPage; rows.length < count; page += 1) {
    const found = await listTasks(ctx, { ...filter, limit: TASKS_PAGE_SIZE, page });
    rows.push(...found.rows.slice(page === firstPage ? offset % TASKS_PAGE_SIZE : 0));
    if (found.rows.length < TASKS_PAGE_SIZE) break;
  }
  return rows.slice(0, count);
}
