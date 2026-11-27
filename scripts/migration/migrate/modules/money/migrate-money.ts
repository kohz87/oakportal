import type { MigrationContext, ModuleResult } from "../../context/types";
import { SOURCE_MONEY } from "../../source-map/source-money";
import { applyLateLinks } from "../../engine/apply-late-links";
import { runSpecs } from "../../engine/run-specs";
import { MONEY_SPECS } from "./money-specs";

// Money: exchange rates, chart of accounts, agreements, client service fees and billing.
export async function migrateMoney(ctx: MigrationContext): Promise<ModuleResult> {
  const coa = SOURCE_MONEY.ChartOfAccount;
  const live = await ctx.source.readTable({
    table: coa.table,
    columns: [coa.cols.code],
    tenant: { column: coa.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: true },
    isNull: [coa.cols.deletedAt],
  });
  ctx.liveAccountCodes = new Set(live.map((r) => String(r[coa.cols.code])));
  const result = await runSpecs(ctx, "money", MONEY_SPECS);
  // Links that needed money rows (a client service's agreement) are set now that the agreements are copied.
  const before = ctx.warnings.length;
  await applyLateLinks(ctx, "money", () => true, true);
  result.warnings.push(...ctx.warnings.slice(before));
  return result;
}
