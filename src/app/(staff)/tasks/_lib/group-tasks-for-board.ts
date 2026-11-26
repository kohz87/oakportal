import type { TaskRowView } from "./to-task-view";

export type BoardColumn = { label: string; tasks: TaskRowView[] };

// Open tasks sit in columns named after their current stage, in pipeline order.
// Completed and cancelled tasks go into their own columns at the end.
export function groupTasksForBoard(rows: readonly TaskRowView[]): BoardColumn[] {
  const open = new Map<string, { position: number; tasks: TaskRowView[] }>();
  const completed: TaskRowView[] = [];
  const cancelled: TaskRowView[] = [];
  for (const row of rows) {
    if (row.status === "COMPLETED") {
      completed.push(row);
      continue;
    }
    if (row.status === "CANCELLED") {
      cancelled.push(row);
      continue;
    }
    const label = row.stageName ?? "No stage";
    const position = row.stagePosition ?? Number.MAX_SAFE_INTEGER;
    const column = open.get(label) ?? { position, tasks: [] };
    column.tasks.push(row);
    column.position = Math.min(column.position, position);
    open.set(label, column);
  }
  const columns: BoardColumn[] = [...open.entries()]
    .sort((a, b) => a[1].position - b[1].position)
    .map(([label, column]) => ({ label, tasks: column.tasks }));
  if (completed.length > 0) columns.push({ label: "Completed", tasks: completed });
  if (cancelled.length > 0) columns.push({ label: "Cancelled", tasks: cancelled });
  return columns;
}
