export type DeadlineTiming = "OVERDUE" | "DUE_TODAY" | "UPCOMING";

// Timing of an open deadline against today's Singapore day key. Closed deadlines have no timing.
export function deadlineTiming(status: string, dueDay: string, todayKey: string): DeadlineTiming | null {
  if (status !== "OPEN") return null;
  if (dueDay < todayKey) return "OVERDUE";
  if (dueDay === todayKey) return "DUE_TODAY";
  return "UPCOMING";
}
