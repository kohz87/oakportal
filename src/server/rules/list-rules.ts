import { requirePermission } from "@/lib/permissions/require-permission";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listRulesSchema } from "./schemas";

export type ListRulesInput = { includeArchived?: boolean };

// Rules in code order with the current published version number and whether a draft is open.
export async function listRules(ctx: Ctx, input: ListRulesInput = {}) {
  const { includeArchived } = parseOrThrow(listRulesSchema, input);
  await requirePermission(ctx, "rules", "read");
  const db = getScopedDb(ctx);
  const rules = await db.deadlineRule.findMany({
    where: includeArchived ? {} : { archivedAt: null },
    orderBy: { code: "asc" },
  });
  const ruleIds = rules.map((rule) => rule.id);
  const versions = ruleIds.length === 0 ? [] : await db.deadlineRuleVersion.findMany({
    where: { ruleId: { in: ruleIds } },
    select: { id: true, ruleId: true, version: true, state: true },
  });
  return rules.map((rule) => {
    const current = versions.find((version) => version.id === rule.currentVersionId);
    return {
      id: rule.id,
      code: rule.code,
      name: rule.name,
      description: rule.description,
      isActive: rule.isActive,
      archivedAt: rule.archivedAt,
      currentVersion: current ? current.version : null,
      hasDraft: versions.some((version) => version.ruleId === rule.id && version.state === "DRAFT"),
    };
  });
}
