import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import type { DeadlineGroupRow } from "./group-deadline-matrix";

// One deadline on a calendar day, with what the day cell needs to show it as a chip.
export type CalendarItem = {
  id: string;
  ruleCode: string | null;
  ruleName: string | null;
  companyName: string | null;
  status: string;
  unconfirmed: boolean;
};

export type CalendarDay = { day: string; total: number; open: number; ids: string[]; items: CalendarItem[] };

// One entry per due day, earliest first.
export function groupDeadlineCalendar(rows: DeadlineGroupRow[]): CalendarDay[] {
  const byDay = new Map<string, CalendarDay>();
  for (const row of rows) {
    const entry = byDay.get(row.dueDay) ?? { day: row.dueDay, total: 0, open: 0, ids: [], items: [] };
    entry.total += 1;
    if (row.status === "OPEN") entry.open += 1;
    entry.ids.push(row.id);
    entry.items.push({
      id: row.id,
      ruleCode: row.ruleCode,
      ruleName: row.ruleName,
      companyName: row.companyName,
      status: row.status,
      unconfirmed: deadlineNeedsCheck(row),
    });
    byDay.set(row.dueDay, entry);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
