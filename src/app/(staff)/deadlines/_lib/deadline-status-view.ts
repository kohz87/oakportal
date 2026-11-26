import type { PillTone } from "@/components/ui";

export type DeadlineStatusView = { label: string; tone: PillTone };

// The word and colour a deadline row shows. Timing only applies to open deadlines.
export function deadlineStatusView(status: string, timing: string | null): DeadlineStatusView {
  if (status === "COMPLETED") return { label: "Filed", tone: "green" };
  if (status === "WAIVED") return { label: "Waived", tone: "grey" };
  if (status === "CANCELLED") return { label: "Cancelled", tone: "grey" };
  if (timing === "OVERDUE") return { label: "Overdue", tone: "red" };
  if (timing === "DUE_TODAY") return { label: "Due today", tone: "amber" };
  return { label: "Pending filing", tone: "amber" };
}
