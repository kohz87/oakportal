import type { RuleDefinition } from "./schemas";
import { milestoneRows } from "./milestone-rows";
import { parameterRows } from "./parameter-rows";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Replaces the parameters and milestones of a draft version with the rows of a validated definition.
export async function writeVersionChildren(db: ScopedTx, workspaceId: string, versionId: string, definition: RuleDefinition): Promise<void> {
  await db.deadlineRuleParameterDefinition.deleteMany({ where: { ruleVersionId: versionId } });
  await db.deadlineMilestoneTemplate.deleteMany({ where: { ruleVersionId: versionId } });
  const parameters = parameterRows(definition);
  if (parameters.length > 0) {
    await db.deadlineRuleParameterDefinition.createMany({ data: parameters.map((row) => ({ ...row, workspaceId, ruleVersionId: versionId })) });
  }
  await db.deadlineMilestoneTemplate.createMany({ data: milestoneRows(definition).map((row) => ({ ...row, workspaceId, ruleVersionId: versionId })) });
}
