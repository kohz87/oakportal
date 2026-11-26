import type { MigrationContext } from "../../context/types";
import { delegateFor } from "../../engine/delegate-for";
import { SOURCE_WORK } from "../../source-map/source-work";

// Sets DeadlineRule.currentVersionId once the versions are copied. Returns how many rules were linked.
export async function linkCurrentVersions(ctx: MigrationContext): Promise<number> {
  const rule = SOURCE_WORK.DeadlineRule;
  const current = rule.cols.currentVersionId;
  if (!current) return 0;
  const rows = await ctx.source.query<{ id: string; current: string | null }>(
    `SELECT "${rule.cols.id}" AS id, "${current}" AS current FROM "${rule.table}"
     WHERE "${rule.cols.tenantId}" = $1 AND "${current}" IS NOT NULL`,
    [ctx.sourceTenantId],
  );
  const deadlineRule = delegateFor(ctx, "DeadlineRule");
  let linked = 0;
  for (const row of rows) {
    const ruleId = ctx.copied.get("DeadlineRule")?.get(row.id);
    const versionId = row.current === null ? undefined : ctx.copied.get("DeadlineRuleVersion")?.get(row.current);
    if (ruleId === undefined || versionId === undefined) continue;
    if (!ctx.dryRun) await deadlineRule.update({ where: { id: ruleId }, data: { currentVersionId: versionId } });
    linked += 1;
  }
  return linked;
}
