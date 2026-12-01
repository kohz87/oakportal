import type { getScopedDb } from "@/lib/db/scoped";
import { chunkIds } from "@/lib/ids/chunk-ids";

type ScopedDb = ReturnType<typeof getScopedDb>;

export type CompanyLevelOccurrence = { id: string; companyId: string; milestoneKey: string; status: string; operativeDueDate: Date; cycleId: string; ruleId: string };

// Most rows one query reads; the unlinked open deadlines of a company are a handful, so this is a guard, not a page size.
const TAKE = 2000;

// The open deadlines of these companies that no service owns or delivers (clientServiceId and deliveryClientServiceId both empty) and
// whose cycle is for one of these rules, earliest first, each with the rule of its cycle. The one place the company-level fallback is
// matched, by rule id, so the Services table and the service drawer agree. Id lists are cut into groups; reads only.
export async function findCompanyLevelOccurrences(scoped: ScopedDb, companyIds: readonly string[], ruleIds: readonly string[]): Promise<CompanyLevelOccurrence[]> {
  const found: CompanyLevelOccurrence[] = [];
  if (companyIds.length === 0 || ruleIds.length === 0) return found;
  for (const companies of chunkIds([...new Set(companyIds)])) {
    for (const rules of chunkIds([...new Set(ruleIds)])) {
      const cycles = await scoped.serviceCycle.findMany({ where: { companyId: { in: companies }, ruleId: { in: rules } }, select: { id: true, ruleId: true } });
      const ruleOfCycle = new Map(cycles.map((cycle) => [cycle.id, cycle.ruleId]));
      for (const cycleIds of chunkIds([...ruleOfCycle.keys()])) {
        const rows = await scoped.deadlineOccurrence.findMany({
          where: { cycleId: { in: cycleIds }, companyId: { in: companies }, status: "OPEN", clientServiceId: null, deliveryClientServiceId: null },
          orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
          take: TAKE,
          select: { id: true, companyId: true, milestoneKey: true, status: true, operativeDueDate: true, cycleId: true },
        });
        for (const row of rows) found.push({ ...row, ruleId: ruleOfCycle.get(row.cycleId) ?? "" });
      }
    }
  }
  return found.sort((a, b) => a.operativeDueDate.getTime() - b.operativeDueDate.getTime() || a.id.localeCompare(b.id));
}
