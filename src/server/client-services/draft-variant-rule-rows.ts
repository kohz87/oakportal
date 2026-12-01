import type { getScopedDb } from "@/lib/db/scoped";
import { buildClientRuleRow, type ClientRuleRowDraft } from "./build-client-rule-row";
import { loadRuleCatalog } from "./load-rule-catalog";

type ScopedDb = ReturnType<typeof getScopedDb>;

// The rule rows a service of this variant starts with: one per live variant link, built the same way assigning a service builds them.
// Reads only. A variant with no live links gives an empty list. A rule with no published version comes back with no evaluated
// version (lastEvaluatedVersionId null): it cannot calculate, and nothing would fill it in later.
export async function draftVariantRuleRows(scoped: ScopedDb, serviceVariantId: string, explicit: Record<string, unknown> = {}): Promise<ClientRuleRowDraft[]> {
  const links = await scoped.serviceVariantDeadlineRule.findMany({
    where: { serviceVariantId, archivedAt: null },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  if (links.length === 0) return [];
  const catalog = await loadRuleCatalog(scoped, links.map((l) => l.ruleId));
  return links.map((link) => buildClientRuleRow(link, catalog.get(link.ruleId), explicit));
}
