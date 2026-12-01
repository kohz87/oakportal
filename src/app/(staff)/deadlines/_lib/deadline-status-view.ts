import type { PillTone } from "@/components/ui";

export type DeadlineStatusKind = "filed" | "waived" | "cancelled" | "overdue" | "due_today" | "to_confirm" | "pending";
export type DeadlineStatusView = { kind: DeadlineStatusKind; label: string; tone: PillTone };

// The one status a deadline shows, in the cards, matrix, table, calendar, drawer and workload. Timing only applies to open
// deadlines. An open deadline is exactly one of: Overdue (with "date to check" when its date is not settled), To be confirmed
// (date not settled, not yet late), Due today, or Pending filing. The count tiles use the same split, so they add up.
export function deadlineStatusView(status: string, timing: string | null, needsCheck = false): DeadlineStatusView {
  if (status === "COMPLETED") return { kind: "filed", label: "Filed", tone: "green" };
  if (status === "WAIVED") return { kind: "waived", label: "Waived", tone: "grey" };
  if (status === "CANCELLED") return { kind: "cancelled", label: "Cancelled", tone: "grey" };
  if (timing === "OVERDUE") return { kind: "overdue", label: needsCheck ? "Overdue · date to check" : "Overdue", tone: "red" };
  if (needsCheck) return { kind: "to_confirm", label: "To be confirmed", tone: "blue" };
  if (timing === "DUE_TODAY") return { kind: "due_today", label: "Due today", tone: "amber" };
  return { kind: "pending", label: "Pending filing", tone: "amber" };
}
