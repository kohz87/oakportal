import { NotFoundError } from "@/lib/errors";
import { loadRuleVersion } from "./load-rule-version";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The rule with its current and draft versions and the version list, read through the given scoped client.
export async function buildRuleView(db: ScopedTx, ruleId: string) {
  const rule = await db.deadlineRule.findFirst({ where: { id: ruleId } });
  if (!rule) throw new NotFoundError("Deadline rule not found.");
  const versions = await db.deadlineRuleVersion.findMany({ where: { ruleId }, orderBy: { version: "desc" } });
  const currentRow = versions.find((version) => version.id === rule.currentVersionId);
  const draftRow = versions.find((version) => version.state === "DRAFT");
  return {
    rule,
    current: currentRow ? await loadRuleVersion(db, currentRow.id) : null,
    draft: draftRow ? await loadRuleVersion(db, draftRow.id) : null,
    versions: versions.map((version) => ({
      id: version.id,
      version: version.version,
      state: version.state,
      draftRevision: version.draftRevision,
      configHash: version.configHash,
      publishedAt: version.publishedAt,
    })),
  };
}
