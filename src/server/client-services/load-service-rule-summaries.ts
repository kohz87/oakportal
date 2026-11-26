import type { getScopedDb } from "@/lib/db/scoped";
import { asRecord } from "./as-record";

type ScopedDb = ReturnType<typeof getScopedDb>;
export type ServiceRuleSummary = {
  ruleId: string;
  ruleCode: string;
  ruleName: string;
  enabled: boolean;
  applicabilityState: string;
  applicabilityReason: string | null;
  // The values entered for this service so far, by parameter key.
  parameterValues: Record<string, unknown>;
};

// Rule rows of several services, grouped by service id. Rule names come from a second scoped query.
export async function loadServiceRuleSummaries(scoped: ScopedDb, serviceIds: string[]): Promise<Map<string, ServiceRuleSummary[]>> {
  const rows = await scoped.clientServiceDeadlineRule.findMany({
    where: { clientServiceId: { in: serviceIds } },
    orderBy: [{ id: "asc" }],
    select: { clientServiceId: true, ruleId: true, enabled: true, applicabilityState: true, applicabilityReason: true, parameterValues: true },
  });
  const rules = await scoped.deadlineRule.findMany({
    where: { id: { in: [...new Set(rows.map((r) => r.ruleId))] } },
    select: { id: true, code: true, name: true },
  });
  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const byService = new Map<string, ServiceRuleSummary[]>();
  for (const row of rows) {
    const rule = ruleById.get(row.ruleId);
    const list = byService.get(row.clientServiceId) ?? [];
    list.push({
      ruleId: row.ruleId,
      ruleCode: rule?.code ?? "",
      ruleName: rule?.name ?? "",
      enabled: row.enabled,
      applicabilityState: row.applicabilityState,
      applicabilityReason: row.applicabilityReason,
      parameterValues: asRecord(row.parameterValues),
    });
    byService.set(row.clientServiceId, list);
  }
  return byService;
}
