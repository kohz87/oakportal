import type { Ctx } from "@/lib/ctx/types";
import { clampPage } from "@/lib/sort/clamp-page";
import { listTasks } from "@/server/tasks/list-tasks";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { loadTaskWindow, TASKS_PAGE_SIZE, type TaskRows } from "./load-task-window";
import type { TaskShow } from "./task-show";

const DONE_FIRST_LATEST = { key: "dueLabel", dir: "desc" } as const;

// The groups each view lists, in order: Open is what is still to do (earliest due first); Done is the latest due first; All is open tasks first,
// then completed, then cancelled, so open work comes first on page 1 however long the history is.
const STEPS: Record<TaskShow, Record<string, unknown>[]> = {
  open: [{ open: true }],
  done: [{ status: "COMPLETED", sort: DONE_FIRST_LATEST }],
  all: [{ open: true }, { status: "COMPLETED", sort: DONE_FIRST_LATEST }, { status: "CANCELLED", sort: DONE_FIRST_LATEST }],
};

// One page (50) of the company's tasks for the Tasks tab, with the total of the view and the page read (a page past the end reads the last), or
// null when this person may not read tasks. The groups are counted first, so a page that starts in the second group takes its rows from there.
export async function loadCompanyTasks(ctx: Ctx, companyId: string, show: TaskShow, page = 1): Promise<{ rows: TaskRows; total: number; page: number } | null> {
  return loadIfPermitted(async () => {
    const steps = STEPS[show].map((filter) => ({ companyId, ...filter }));
    const totals = await Promise.all(steps.map(async (filter) => (await listTasks(ctx, { ...filter, limit: 1 })).total));
    const total = totals.reduce((sum, count) => sum + count, 0);
    const current = clampPage(page, total, TASKS_PAGE_SIZE);
    const rows: TaskRows = [];
    let before = 0;
    for (const [index, filter] of steps.entries()) {
      const from = Math.max(0, (current - 1) * TASKS_PAGE_SIZE - before);
      if (from < totals[index] && rows.length < TASKS_PAGE_SIZE) rows.push(...(await loadTaskWindow(ctx, filter, from, Math.min(TASKS_PAGE_SIZE - rows.length, totals[index] - from))));
      before += totals[index];
    }
    return { rows, total, page: current };
  });
}
