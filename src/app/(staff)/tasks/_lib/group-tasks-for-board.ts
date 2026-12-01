import { boardColumnLabel } from "./board-column-label";
import type { TaskRowView } from "./to-task-view";

export type BoardColumn = { label: string; tasks: TaskRowView[] };

const MAX_STAGE_COLUMNS = 6;

// The rows are one pipeline's tasks. There is a column for each stage up to the furthest one an open task is at (at least one, at
// most six; later stages fold into the sixth), then Completed. A task sits in the column of its current stage position (positions
// start at 1; a task with no stage sits in the first). When no open task has a stage (ad hoc tasks), the one column is called Open. Cancelled tasks get a last column only when there are some.
export function groupTasksForBoard(rows: readonly TaskRowView[]): BoardColumn[] {
  const open = rows.filter((row) => row.status !== "COMPLETED" && row.status !== "CANCELLED");
  const furthest = Math.max(1, ...open.map((row) => row.stagePosition ?? 1));
  const count = Math.min(furthest, MAX_STAGE_COLUMNS);
  const buckets: TaskRowView[][] = Array.from({ length: count }, () => []);
  const completed: TaskRowView[] = [];
  const cancelled: TaskRowView[] = [];
  for (const row of rows) {
    if (row.status === "COMPLETED") completed.push(row);
    else if (row.status === "CANCELLED") cancelled.push(row);
    else buckets[Math.min(Math.max((row.stagePosition ?? 1) - 1, 0), count - 1)]?.push(row);
  }
  const noStages = open.every((row) => row.stagePosition === null);
  const columns: BoardColumn[] = buckets.map((tasks, index) => ({ label: noStages ? "Open" : boardColumnLabel(index, tasks), tasks }));
  columns.push({ label: "Completed", tasks: completed });
  if (cancelled.length > 0) columns.push({ label: "Cancelled", tasks: cancelled });
  return columns;
}
