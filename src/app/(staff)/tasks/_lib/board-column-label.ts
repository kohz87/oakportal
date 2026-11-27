import type { TaskRowView } from "./to-task-view";

// The label of one stage column: the stage name when every task in it is at a stage of that name, otherwise "Stage n".
export function boardColumnLabel(index: number, tasks: readonly TaskRowView[]): string {
  const names = new Set(tasks.map((task) => task.stageName ?? ""));
  const only = names.size === 1 ? [...names][0] : "";
  return only ? only : "Stage " + String(index + 1);
}
