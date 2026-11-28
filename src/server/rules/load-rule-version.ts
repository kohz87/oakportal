import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// One version with its parameters and milestones, read through the given scoped client.
export async function loadRuleVersion(db: ScopedTx, versionId: string) {
  const version = await db.deadlineRuleVersion.findFirst({ where: { id: versionId } });
  if (!version) throw new NotFoundError("Deadline rule version not found.");
  const [parameters, milestones] = await Promise.all([
    db.deadlineRuleParameterDefinition.findMany({ where: { ruleVersionId: versionId }, orderBy: { displayOrder: "asc" } }),
    db.deadlineMilestoneTemplate.findMany({ where: { ruleVersionId: versionId }, orderBy: { displayOrder: "asc" } }),
  ]);
  return { ...version, parameters, milestones };
}
