import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import type { RuleParameterDetail } from "./rule-parameter-detail";

// Parameter definitions (with labels and required flags) of a rule's published version, or of its latest draft when nothing is published yet.
export async function loadRuleParameters(ctx: Ctx, ruleId: string): Promise<RuleParameterDetail[]> {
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
  const rows = await scoped.deadlineRuleParameterDefinition.findMany({
    where: { ruleVersionId: versionId },
    orderBy: [{ displayOrder: "asc" }, { key: "asc" }],
    select: { key: true, label: true, type: true, isRequired: true, validation: true },
  });
  return rows.map((row) => ({ key: row.key, label: row.label, type: row.type, required: row.isRequired, validation: row.validation }));
}
