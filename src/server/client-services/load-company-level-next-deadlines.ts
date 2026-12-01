import type { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { chunkIds } from "@/lib/ids/chunk-ids";
import { findCompanyLevelOccurrences } from "./find-company-level-occurrences";

type ScopedDb = ReturnType<typeof getScopedDb>;

/** ruleId is the rule of the cycle, so the caller need not read the cycle again. */
export type CompanyLevelNext = { day: string; cycleId: string; ruleId: string };

// The fallback for services with no open deadline of their own: the earliest open deadline of the same company that no service owns
// or delivers yet, whose rule is one the service runs with the rule switched on. The caller passes only services that are running
// (active or paused). A deadline that another service delivers is never offered, and one rule's deadline is never shown on a service
// that does not run that rule. Reads only.
export async function loadCompanyLevelNextDeadlines(scoped: ScopedDb, services: readonly { id: string; companyId: string }[]): Promise<Map<string, CompanyLevelNext>> {
  const found = new Map<string, CompanyLevelNext>();
  if (services.length === 0) return found;
  const ruleRows = (
    await Promise.all(chunkIds(services.map((s) => s.id)).map((ids) => scoped.clientServiceDeadlineRule.findMany({ where: { clientServiceId: { in: ids }, enabled: true }, select: { clientServiceId: true, ruleId: true } })))
  ).flat();
  const rulesOf = new Map<string, Set<string>>();
  for (const row of ruleRows) rulesOf.set(row.clientServiceId, (rulesOf.get(row.clientServiceId) ?? new Set()).add(row.ruleId));
  const occurrences = await findCompanyLevelOccurrences(scoped, services.map((s) => s.companyId), [...new Set(ruleRows.map((row) => row.ruleId))]);
  for (const service of services) {
    const mine = rulesOf.get(service.id);
    const hit = mine ? occurrences.find((o) => o.companyId === service.companyId && mine.has(o.ruleId)) : undefined;
    if (hit) found.set(service.id, { day: storedDayKey(hit.operativeDueDate), cycleId: hit.cycleId, ruleId: hit.ruleId });
  }
  return found;
}
