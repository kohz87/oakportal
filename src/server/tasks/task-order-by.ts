import type { Prisma } from "@/generated/prisma/client";
import type { SortState } from "@/lib/sort/sort-types";

const DEFAULT_ORDER: Prisma.TaskOrderByWithRelationInput[] = [{ dueDate: "asc" }, { createdAt: "desc" }, { id: "asc" }];

// The database order of the task list. The task's own title and due date are sorted by the database (tasks with no date always last); the other
// columns come from other tables and are sorted in memory (see taskSortValue), so they get the default order here.
export function taskOrderBy(sort: SortState | undefined): Prisma.TaskOrderByWithRelationInput[] {
  if (sort?.key === "title") return [{ title: sort.dir }, { id: "asc" }];
  if (sort?.key === "dueLabel") return [{ dueDate: { sort: sort.dir, nulls: "last" } }, { createdAt: "desc" }, { id: "asc" }];
  return DEFAULT_ORDER;
}
