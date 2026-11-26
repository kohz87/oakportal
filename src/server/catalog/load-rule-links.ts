import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toVariantRuleLinkDto, type VariantRuleLinkDto } from "./to-variant-rule-link-dto";

// Live rule links for the given variants, with each rule's code and name. Two scoped queries, assembled in code.
export async function loadRuleLinks(ctx: Ctx, variantIds: string[]): Promise<VariantRuleLinkDto[]> {
  const scoped = getScopedDb(ctx);
  const links = await scoped.serviceVariantDeadlineRule.findMany({
    where: { serviceVariantId: { in: variantIds }, archivedAt: null },
    orderBy: [{ displayOrder: "asc" }],
  });
  const ruleIds = [...new Set(links.map((link) => link.ruleId))];
  const rules = await scoped.deadlineRule.findMany({
    where: { id: { in: ruleIds } },
    select: { id: true, code: true, name: true },
  });
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  return links.map((link) => toVariantRuleLinkDto(link, byId.get(link.ruleId)));
}
