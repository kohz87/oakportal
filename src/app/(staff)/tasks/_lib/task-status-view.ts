import type { PillTone } from "@/components/ui";

export type StatusView = { label: string; tone: PillTone };

const TASK_STATUS: Record<string, StatusView> = {
  NOT_STARTED: { label: "Not started", tone: "grey" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  PAUSED: { label: "Paused", tone: "amber" },
  COMPLETED: { label: "Completed", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "grey" },
};

// Label and pill tone for a task status (NOT_STARTED, IN_PROGRESS, ...).
export function taskStatusView(status: string): StatusView {
  return TASK_STATUS[status] ?? { label: status, tone: "grey" };
}
