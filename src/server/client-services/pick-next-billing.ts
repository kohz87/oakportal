export interface NextBilling {
  /** The expected day, YYYY-MM-DD. */
  dayKey: string;
  /** Overdue when the day is before today; otherwise open. */
  status: "OVERDUE" | "OPEN";
}

// The next billing a company is waiting on: the earliest open occurrence (day keys sort as text). Null when nothing is open.
export function pickNextBilling(occurrences: readonly { status: string; dayKey: string }[], todayKey: string): NextBilling | null {
  let next: string | null = null;
  for (const occurrence of occurrences) {
    if (occurrence.status === "OPEN" && (next === null || occurrence.dayKey < next)) next = occurrence.dayKey;
  }
  if (next === null) return null;
  return { dayKey: next, status: next < todayKey ? "OVERDUE" : "OPEN" };
}
