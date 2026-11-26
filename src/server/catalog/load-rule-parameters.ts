import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import type { RuleParameter } from "./validate-rule-defaults";

// Parameter definitions of a rule's published version, or of its latest draft when nothing is published yet.
export async function loadRuleParameters(ctx: Ctx, ruleId: string): Promise<RuleParameter[]> {
  const scoped = getScopedDb(ctx);
  const rule = await scoped.deadlineRule.findFirst({
    where: { id: ruleId, isActive: true, archivedAt: null },
    select: { id: true, currentVersionId: true },
  });
  if (!rule) throw new NotFoundError("Deadline rule not found or archived.");
  let versionId = rule.currentVersionId;
  if (!versionId) {
    const draft = await scoped.deadlineRuleVersion.findFirst({
      where: { ruleId, state: "DRAFT" },
      orderBy: { version: "desc" },
      select: { id: true },
    });
    versionId = draft?.id ?? null;
  }
  if (!versionId) return [];
  return scoped.deadlineRuleParameterDefinition.findMany({
    where: { ruleVersionId: versionId },
    select: { key: true, type: true, validation: true },
  });
}
