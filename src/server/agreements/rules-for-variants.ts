import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildClientRuleRow, type ClientRuleRowDraft } from "@/server/client-services/build-client-rule-row";
import { loadRuleCatalog } from "@/server/client-services/load-rule-catalog";

// The deadline rules each variant starts with, built once before the transaction (no parameter values yet).
export async function rulesForVariants(ctx: Ctx, variantIds: string[]): Promise<Map<string, ClientRuleRowDraft[]>> {
  const scoped = getScopedDb(ctx);
  const links = await scoped.serviceVariantDeadlineRule.findMany({
    where: { serviceVariantId: { in: [...new Set(variantIds)] }, archivedAt: null },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  const catalog = await loadRuleCatalog(scoped, links.map((link) => link.ruleId));
  const out = new Map<string, ClientRuleRowDraft[]>();
  for (const variantId of new Set(variantIds)) {
    out.set(
      variantId,
      links
        .filter((link) => link.serviceVariantId === variantId)
        .map((link) => buildClientRuleRow(link, catalog.get(link.ruleId), {})),
    );
  }
  return out;
}
