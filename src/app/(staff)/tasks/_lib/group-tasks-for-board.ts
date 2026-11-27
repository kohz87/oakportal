import { boardColumnLabel } from "./board-column-label";
import type { TaskRowView } from "./to-task-view";

export type BoardColumn = { label: string; tasks: TaskRowView[] };

const STAGE_COLUMNS = 4;

// The board always has four stage columns and then Completed. A task sits in the column of its current stage position
// (positions start at 1; the fourth takes any later stage, and a task with no stage sits in the first). Cancelled tasks get a fifth column
// only when there are some.
export function groupTasksForBoard(rows: readonly TaskRowView[]): BoardColumn[] {
  const buckets: TaskRowView[][] = Array.from({ length: STAGE_COLUMNS }, () => []);
  const completed: TaskRowView[] = [];
  const cancelled: TaskRowView[] = [];
  for (const row of rows) {
    if (row.status === "COMPLETED") completed.push(row);
    else if (row.status === "CANCELLED") cancelled.push(row);
    else {
      const index = Math.min(Math.max((row.stagePosition ?? 1) - 1, 0), STAGE_COLUMNS - 1);
      buckets[index]?.push(row);
    }
  }
  const columns: BoardColumn[] = buckets.map((tasks, index) => ({ label: boardColumnLabel(index, tasks), tasks }));
  columns.push({ label: "Completed", tasks: completed });
  if (cancelled.length > 0) columns.push({ label: "Cancelled", tasks: cancelled });
  return columns;
}
