import type { MigrationContext, ModuleResult } from "../context/types";
import { copyTable } from "./copy-table";
import type { TableSpec } from "./types";

// Runs the table specs of one module in order, so parents come before their children.
export async function runSpecs(ctx: MigrationContext, module: string, specs: readonly TableSpec[]): Promise<ModuleResult> {
  const result: ModuleResult = { module, read: 0, written: 0, skipped: 0, warnings: [], tables: {} };
  const warningsBefore = ctx.warnings.length;
  for (const spec of specs) {
    const counts = await copyTable(ctx, module, spec);
    result.tables[spec.label ?? spec.target] = counts;
    result.read += counts.read;
    result.written += counts.written;
    result.skipped += counts.skipped;
  }
  result.warnings = ctx.warnings.slice(warningsBefore);
  return result;
}
