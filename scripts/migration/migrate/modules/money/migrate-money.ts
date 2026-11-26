import type { MigrationContext, ModuleResult } from "../../context/types";
import { SOURCE_MONEY } from "../../source-map/source-money";
import { runSpecs } from "../../engine/run-specs";
import { MONEY_SPECS } from "./money-specs";

// Money: exchange rates, chart of accounts, agreements, client service fees and billing.
export async function migrateMoney(ctx: MigrationContext): Promise<ModuleResult> {
  const coa = SOURCE_MONEY.ChartOfAccount;
  const live = await ctx.source.query<{ code: string }>(
    `SELECT "${coa.cols.code}" AS code FROM "${coa.table}"
     WHERE ("${coa.cols.tenantId}" = $1 OR "${coa.cols.tenantId}" IS NULL) AND "${coa.cols.deletedAt}" IS NULL`,
    [ctx.sourceTenantId],
  );
  ctx.liveAccountCodes = new Set(live.map((r) => r.code));
  return runSpecs(ctx, "money", MONEY_SPECS);
}
