import type { MigrationContext } from "../../context/types";
import { delegateFor } from "../../engine/delegate-for";
import { SOURCE_WORK } from "../../source-map/source-work";

// Sets DeadlineRule.currentVersionId once the versions are copied. Returns how many rules were linked.
export async function linkCurrentVersions(ctx: MigrationContext): Promise<number> {
  const rule = SOURCE_WORK.DeadlineRule;
  const current = rule.cols.currentVersionId;
  if (!current) return 0;
  const found = await ctx.source.readTable({
    table: rule.table,
    columns: [rule.cols.id, current],
    tenant: { column: rule.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
    notNull: [current],
  });
  const rows = found.map((r) => ({ id: String(r[rule.cols.id]), current: r[current] === null ? null : String(r[current]) }));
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
