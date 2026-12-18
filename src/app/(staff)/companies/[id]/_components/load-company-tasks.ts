import type { Ctx } from "@/lib/ctx/types";
import { listTasks } from "@/server/tasks/list-tasks";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import type { TaskShow } from "./task-show";

/** How many tasks the Tasks tab lists at once; the rest are one click away in Tasks. */
export const TASKS_SHOWN = 50;

type Found = Awaited<ReturnType<typeof listTasks>>;

// The company's tasks for the Tasks tab, or null when this person may not read tasks. Open shows what is still to do (earliest due first); Done
// shows the latest due first; All asks for open tasks first, then completed, then cancelled, so open work never falls off the end of a long list.
export async function loadCompanyTasks(ctx: Ctx, companyId: string, show: TaskShow): Promise<{ rows: Found["rows"]; total: number } | null> {
  return loadIfPermitted(async () => {
    if (show === "open") {
      const { rows, total } = await listTasks(ctx, { companyId, open: true, limit: TASKS_SHOWN });
      return { rows, total };
    }
    if (show === "done") {
      const { rows, total } = await listTasks(ctx, { companyId, status: "COMPLETED", sort: { key: "dueLabel", dir: "desc" }, limit: TASKS_SHOWN });
      return { rows, total };
    }
    const rows: Found["rows"] = [];
    let total = 0;
    const steps = [{ open: true }, { status: "COMPLETED", sort: { key: "dueLabel", dir: "desc" } }, { status: "CANCELLED", sort: { key: "dueLabel", dir: "desc" } }];
    for (const filter of steps) {
      // Even when the list is full the next step is asked for one row, so its total still counts.
      const found = await listTasks(ctx, { companyId, ...filter, limit: Math.max(1, TASKS_SHOWN - rows.length) });
      total += found.total;
      if (rows.length < TASKS_SHOWN) rows.push(...found.rows.slice(0, TASKS_SHOWN - rows.length));
    }
    return { rows, total };
  });
}
