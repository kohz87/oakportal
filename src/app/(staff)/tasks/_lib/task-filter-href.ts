import type { TaskListFilters } from "./read-task-list-filters";

export type TaskFilterChange = Partial<TaskListFilters> & { taskId?: string };

// The /tasks link for a set of filters. Empty filters are left out of the query.
export function buildTaskListHref(filters: TaskFilterChange): string {
  const params = new URLSearchParams();
  if (filters.view === "board") params.set("view", "board");
  if (filters.quick) params.set("quick", filters.quick);
  if (filters.status) params.set("status", filters.status);
  if (filters.companyId) params.set("company", filters.companyId);
  if (filters.ownerId) params.set("owner", filters.ownerId);
  if (filters.q) params.set("q", filters.q);
  if (filters.pipeline && filters.view === "board") params.set("pipeline", filters.pipeline);
  if (filters.taskId) params.set("task", filters.taskId);
  const query = params.toString();
  return query === "" ? "/tasks" : "/tasks?" + query;
}
