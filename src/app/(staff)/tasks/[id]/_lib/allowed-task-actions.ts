export type TaskAction = "pause" | "resume" | "cancel" | "complete";

// The status changes a task in this state can take. The service checks completion against the required stages.
export function allowedTaskActions(status: string): TaskAction[] {
  if (status === "NOT_STARTED" || status === "IN_PROGRESS") return ["pause", "complete", "cancel"];
  if (status === "PAUSED") return ["resume", "cancel"];
  return [];
}
