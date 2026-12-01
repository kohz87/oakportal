import type { TaskQuickFilter } from "./read-task-list-filters";

export type QuickChip = { quick?: TaskQuickFilter; status?: string; label: string };

// The quick filter chips above the list (the other two quick filters live in the "..." filters menu).
export const TASK_QUICK_CHIPS: QuickChip[] = [
  { label: "All" },
  { quick: "mine", label: "Owned by me" },
  { quick: "dueThisWeek", label: "Due this week" },
  { status: "IN_PROGRESS", label: "In progress" },
];
