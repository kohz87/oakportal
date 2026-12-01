import type { SortState } from "@/lib/sort/sort-types";

// True when the database can order the list under this sort (the task's own title and due date), so it can also cut the page.
export function isDbSortedTaskKey(sort: SortState | undefined): boolean {
  return !sort || sort.key === "title" || sort.key === "dueLabel";
}
