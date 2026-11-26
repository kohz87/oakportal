import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { SOURCE_SETUP } from "../../source-map/source-setup";
import { SETUP_SPECS } from "./setup-specs";

// Setup: connectors and their models and usage, the letterhead and company SharePoint folders.
export async function migrateSetup(ctx: MigrationContext): Promise<ModuleResult> {
  const result = await runSpecs(ctx, "setup", SETUP_SPECS);
  const c = SOURCE_SETUP.Connector;
  const shared = await ctx.source.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM "${c.table}" WHERE "${c.cols.workspaceId}" IS NULL AND "${c.cols.deletedAt}" IS NULL`,
  );
  const count = Number(shared[0]?.n ?? 0);
  if (count > 0) {
    const warning = { module: "setup", table: "Connector", sourceId: null, message: count + " shared connector(s) with no workspace are not copied; set them up in Oakportal" };
    ctx.warnings.push(warning);
    result.warnings.push(warning);
  }
  return result;
}
