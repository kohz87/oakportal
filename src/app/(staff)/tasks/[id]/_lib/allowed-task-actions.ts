export type TaskAction = "pause" | "resume" | "cancel" | "complete" | "waitClient" | "retry" | "reopen";

// The status changes a task in this state can take (marking it failed has its own form, see can-mark-failed.ts).
// The service checks completion against the required stages.
export function allowedTaskActions(status: string): TaskAction[] {
  if (status === "NOT_STARTED" || status === "IN_PROGRESS") return ["pause", "complete", "waitClient", "cancel"];
  if (status === "PAUSED") return ["resume", "cancel"];
  if (status === "WAITING_ON_CLIENT") return ["resume", "cancel"];
  if (status === "FAILED") return ["retry", "cancel"];
  if (status === "CANCELLED") return ["reopen"];
  return [];
}
