export type ServiceCycleGroup = { periodKey: string; total: number; open: number; firstDue: string };

export type CycleInput = { periodKey: string | null; status: string; dueDay: string };

// Groups a service's deadlines by cycle period, earliest period first. Deadlines without a period are left out.
export function groupServiceCycles(rows: readonly CycleInput[]): ServiceCycleGroup[] {
  const byPeriod = new Map<string, ServiceCycleGroup>();
  for (const row of rows) {
    if (!row.periodKey) continue;
    const entry = byPeriod.get(row.periodKey) ?? { periodKey: row.periodKey, total: 0, open: 0, firstDue: row.dueDay };
    entry.total += 1;
    if (row.status === "OPEN") entry.open += 1;
    if (row.dueDay < entry.firstDue) entry.firstDue = row.dueDay;
    byPeriod.set(row.periodKey, entry);
  }
  return [...byPeriod.values()].sort((a, b) => a.firstDue.localeCompare(b.firstDue));
}
