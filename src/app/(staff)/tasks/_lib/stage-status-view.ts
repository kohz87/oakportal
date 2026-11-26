import type { StatusView } from "./task-status-view";

const STAGE_STATUS: Record<string, StatusView> = {
  NOT_STARTED: { label: "Not started", tone: "grey" },
  WAITING: { label: "Waiting", tone: "amber" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  COMPLETED: { label: "Completed", tone: "green" },
  SKIPPED: { label: "Skipped", tone: "grey" },
  FAILED: { label: "Failed", tone: "red" },
};

// Label and pill tone for a stage status (NOT_STARTED, WAITING, ...).
export function stageStatusView(status: string): StatusView {
  return STAGE_STATUS[status] ?? { label: status, tone: "grey" };
}
