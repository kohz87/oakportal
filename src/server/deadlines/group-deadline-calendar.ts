import type { DeadlineGroupRow } from "./group-deadline-matrix";

export type CalendarDay = { day: string; total: number; open: number; ids: string[] };

// One entry per due day, earliest first.
export function groupDeadlineCalendar(rows: DeadlineGroupRow[]): CalendarDay[] {
  const byDay = new Map<string, CalendarDay>();
  for (const row of rows) {
    const entry = byDay.get(row.dueDay) ?? { day: row.dueDay, total: 0, open: 0, ids: [] };
    entry.total += 1;
    if (row.status === "OPEN") entry.open += 1;
    entry.ids.push(row.id);
    byDay.set(row.dueDay, entry);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
