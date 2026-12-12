import { mondayOf } from "./monday-of";
import type { DeadlineGroupRow } from "./group-deadline-matrix";

export type WorkloadOwner = {
  ownerId: string | null;
  ownerName: string;
  open: number;
  overdue: number;
  weeks: { weekStart: string; open: number }[];
};

// Open deadlines per owner per week, busiest first (overdue, then open). Owner is the monitoring owner, or the company owner when none is set.
export function groupDeadlineWorkload(rows: DeadlineGroupRow[], todayKey: string): WorkloadOwner[] {
  const owners = new Map<string, { ownerId: string | null; ownerName: string; open: number; overdue: number; weeks: Map<string, number> }>();
  for (const row of rows) {
    if (row.status !== "OPEN") continue;
    const key = row.ownerId ?? "unassigned";
    const owner = owners.get(key) ?? {
      ownerId: row.ownerId,
      ownerName: row.ownerName ?? (row.ownerId ? "Unassigned" : "No owner"),
      open: 0,
      overdue: 0,
      weeks: new Map<string, number>(),
    };
    owner.open += 1;
    if (row.dueDay < todayKey) owner.overdue += 1;
    const week = mondayOf(row.dueDay);
    owner.weeks.set(week, (owner.weeks.get(week) ?? 0) + 1);
    owners.set(key, owner);
  }
  return [...owners.values()]
    .map((o) => ({
      ownerId: o.ownerId,
      ownerName: o.ownerName,
      open: o.open,
      overdue: o.overdue,
      weeks: [...o.weeks].map(([weekStart, open]) => ({ weekStart, open })).sort((a, b) => a.weekStart.localeCompare(b.weekStart)),
    }))
    .sort((a, b) => b.overdue - a.overdue || b.open - a.open || a.ownerName.localeCompare(b.ownerName));
}
