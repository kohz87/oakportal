import type { getScopedDb } from "@/lib/db/scoped";
import type { CyclePlan } from "./build-cycle-plan";

type ScopedDb = ReturnType<typeof getScopedDb>;

export type CompanyDeadlineMatches = {
  // Planned deadlines (cycleKey|milestoneKey|scheduleEntryKey) the company already has a row for, so nothing new is planned for them.
  matchedKeys: Set<string>;
  // The open ones among those rows that no service delivers yet: they get this service as their delivering service.
  openIds: string[];
  // Planned deadlines with a row of the same rule and milestone due within a week but not the same filing: nothing is planned for
  // them either (a second row would be a duplicate if they are the same); a person decides.
  nearMisses: { key: string; deadlineId: string }[];
};

const NEAR_DAYS = 7;
const DAY_MS = 86_400_000;

// Finds the deadlines a company already holds that belong to no service (copied in from another system), or that this service
// already delivers, and that are the same filing as a planned one: same rule and milestone, and the same period END date
// (other systems key periods differently, so keys are not compared), or failing that the same due date. Period first, then date,
// each in due-date order, so the result is the same every run. A closed one still counts (a filed AGM must not come back as a new
// open one); a cancelled one does not. One already delivered by another service, or in claimedIds, is not available.
// Reads only.
export async function findCompanyDeadlineMatches(
  scoped: ScopedDb,
  companyId: string,
  clientServiceId: string,
  planned: CyclePlan,
  claimedIds: ReadonlySet<string> = new Set(),
): Promise<CompanyDeadlineMatches> {
  const matches: CompanyDeadlineMatches = { matchedKeys: new Set(), openIds: [], nearMisses: [] };
  if (planned.occurrences.length === 0) return matches;
  const rows = await scoped.deadlineOccurrence.findMany({
    where: {
      companyId,
      clientServiceId: null,
      status: { not: "CANCELLED" },
      OR: [{ deliveryClientServiceId: null }, { deliveryClientServiceId: clientServiceId }],
    },
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    select: { id: true, status: true, cycleId: true, milestoneKey: true, scheduleEntryKey: true, deliveryClientServiceId: true, calculatedDueDate: true, operativeDueDate: true },
  });
  const existing = rows.filter((row) => !claimedIds.has(row.id));
  if (existing.length === 0) return matches;
  const cycles = await scoped.serviceCycle.findMany({
    where: { id: { in: [...new Set(existing.map((o) => o.cycleId))] } },
    select: { id: true, ruleId: true, periodEnd: true },
  });
  const cycleById = new Map(cycles.map((c) => [c.id, c]));
  const plannedCycleByKey = new Map(planned.cycles.map((c) => [c.cycleKey, c]));
  const taken = new Set<string>();
  for (const occ of planned.occurrences) {
    const cycle = plannedCycleByKey.get(occ.cycleKey);
    if (!cycle) continue;
    const key = occ.cycleKey + "|" + occ.milestoneKey + "|" + occ.scheduleEntryKey;
    // Rows this service already delivers come first, so a linked row keeps matching.
    const candidates = existing
      .filter((row) => {
        if (taken.has(row.id) || cycleById.get(row.cycleId)?.ruleId !== cycle.ruleId || row.milestoneKey !== occ.milestoneKey) return false;
        return occ.scheduleEntryKey === "" || row.scheduleEntryKey === "" || row.scheduleEntryKey === occ.scheduleEntryKey;
      })
      .sort((a, b) => Number(b.deliveryClientServiceId === clientServiceId) - Number(a.deliveryClientServiceId === clientServiceId));
    const due = occ.dueDate.getTime();
    const found =
      candidates.find((row) => cycleById.get(row.cycleId)?.periodEnd.getTime() === cycle.periodEnd.getTime()) ??
      candidates.find((row) => row.calculatedDueDate.getTime() === due || row.operativeDueDate.getTime() === due);
    if (found) {
      taken.add(found.id);
      matches.matchedKeys.add(key);
      if (found.status === "OPEN" && found.deliveryClientServiceId === null) matches.openIds.push(found.id);
      continue;
    }
    const near = candidates.find((row) => Math.abs(row.operativeDueDate.getTime() - due) <= NEAR_DAYS * DAY_MS || Math.abs(row.calculatedDueDate.getTime() - due) <= NEAR_DAYS * DAY_MS);
    if (near) matches.nearMisses.push({ key, deadlineId: near.id });
  }
  return matches;
}
