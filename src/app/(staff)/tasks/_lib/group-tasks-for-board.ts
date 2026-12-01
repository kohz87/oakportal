import { boardColumnIndex } from "./board-column-index";
import { boardColumnLabel } from "./board-column-label";
import type { TaskRowView } from "./to-task-view";

/** key is unique per column (stage names can repeat). */
export type BoardColumn = { key: string; label: string; tasks: TaskRowView[] };

const MAX_STAGE_COLUMNS = 6;


// The rows are one pipeline's tasks. With the pipeline's stages there is one column per stage, empty ones too, so the board shows the
// whole pipeline; a task sits in the column named like its current stage (the one at its position when names repeat), or else in the
// column at its position (or the nearest earlier one), for a task started on an older version whose stages were renamed.
// Without stages (not read) there is a column for each stage up to the furthest one an open task is at (at least one, at most
// six; later stages fold into the sixth). Then Completed, and Cancelled only when there are some. When no open task has a stage
// (ad hoc tasks), the one column is called Open.
export function groupTasksForBoard(rows: readonly TaskRowView[], stages: readonly { position: number; name: string }[] = []): BoardColumn[] {
  const open = rows.filter((row) => row.status !== "COMPLETED" && row.status !== "CANCELLED");
  const noStages = open.every((row) => row.stagePosition === null);
  const ordered = [...stages].sort((a, b) => a.position - b.position);
  const byPipeline = ordered.length > 0 && !(noStages && open.length > 0);
  const furthest = Math.max(1, ...open.map((row) => row.stagePosition ?? 1));
  const count = byPipeline ? ordered.length : Math.min(furthest, MAX_STAGE_COLUMNS);
  const buckets: TaskRowView[][] = Array.from({ length: count }, () => []);
  const completed: TaskRowView[] = [];
  const cancelled: TaskRowView[] = [];
  for (const row of rows) {
    if (row.status === "COMPLETED") completed.push(row);
    else if (row.status === "CANCELLED") cancelled.push(row);
    else if (byPipeline) {
      buckets[boardColumnIndex(ordered, row)]?.push(row);
    } else buckets[Math.min(Math.max((row.stagePosition ?? 1) - 1, 0), count - 1)]?.push(row);
  }
  const columns: BoardColumn[] = buckets.map((tasks, index) => ({
    key: byPipeline ? "stage-" + String(ordered[index]?.position ?? index) + "-" + String(index) : "col-" + String(index),
    label: byPipeline ? (ordered[index]?.name ?? "Stage " + String(index + 1)) : noStages ? "Open" : boardColumnLabel(index, tasks),
    tasks,
  }));
  columns.push({ key: "completed", label: "Completed", tasks: completed });
  if (cancelled.length > 0) columns.push({ key: "cancelled", label: "Cancelled", tasks: cancelled });
  return columns;
}
