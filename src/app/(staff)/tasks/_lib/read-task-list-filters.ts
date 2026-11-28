import { firstParam } from "@/lib/url/first-param";
import { cleanId } from "./clean-id";
import { oneOf } from "./one-of";

export type TaskViewMode = "table" | "board";
export type TaskQuickFilter = "mine" | "dueThisWeek" | "waitingOnClient" | "overdue";

export type TaskListFilters = {
  view: TaskViewMode;
  quick: TaskQuickFilter | undefined;
  status: string | undefined;
  companyId: string | undefined;
  ownerId: string | undefined;
  q: string;
  /** Board only: the pipeline (its id; an old name link also works) whose stages are the columns. */
  pipeline: string | undefined;
};

type SearchParams = Record<string, string | string[] | undefined>;

const QUICK_FILTERS: readonly TaskQuickFilter[] = ["mine", "dueThisWeek", "waitingOnClient", "overdue"];
const STATUSES: readonly string[] = ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED", "COMPLETED", "CANCELLED"];

// Reads the task list filters from the URL. Unknown values are ignored.
export function readTaskListFilters(params: SearchParams): TaskListFilters {
  return {
    view: firstParam(params.view) === "board" ? "board" : "table",
    quick: oneOf(firstParam(params.quick), QUICK_FILTERS),
    status: oneOf(firstParam(params.status), STATUSES),
    companyId: cleanId(firstParam(params.company)),
    ownerId: cleanId(firstParam(params.owner)),
    q: (firstParam(params.q) ?? "").trim().slice(0, 200),
    pipeline: (firstParam(params.pipeline) ?? "").trim().slice(0, 120) || undefined,
  };
}
