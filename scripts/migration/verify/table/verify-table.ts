import type { VerifyContext } from "../context/verify-context";
import { loadTargetColumns, type TargetColumn } from "../../migrate/engine/target-columns";
import { readSourceRows } from "../../migrate/engine/read-source-rows";
import type { TableSpec } from "../../migrate/engine/types";
import { compareCounts } from "../compare/compare-counts";
import { countWorkspaceRows } from "../target/count-workspace-rows";
import type { ReportExpectation, TableVerification } from "../types";
import { emptyTableVerification } from "./empty-table-verification";
import { idNumberJsonFinding } from "./id-number-json-finding";
import { processRow } from "./process-row";

// Verifies one table: every source row the migrator reads (before its row shaping, as the report counts it), the rows
// the shaping leaves out, the rows that remain, the workspace row count and the count checks.
export async function verifyTable(
  ctx: VerifyContext,
  module: string,
  spec: TableSpec,
  expectation: ReportExpectation | null,
): Promise<TableVerification> {
  let cols: Map<string, TargetColumn> | undefined = ctx.columnCache.get(spec.target);
  if (!cols) {
    cols = await loadTargetColumns(ctx.target, spec.target);
    if (cols.size === 0) throw new Error("Oakportal table " + spec.target + " was not found; run the migrations first");
    ctx.columnCache.set(spec.target, cols);
  }
  const read = await readSourceRows(ctx.source, spec, ctx.sourceTenantId);
  const rows = spec.shapeRows ? await spec.shapeRows(read, ctx) : read;
  const tv = emptyTableVerification(module, spec.label ?? spec.target, expectation, read.length);
  const leftOut = read.length - rows.length;
  if (leftOut > 0) {
    tv.verifiedSkipped += leftOut;
    tv.skipReasons["left out by the table rule"] = leftOut;
  }
  for (const row of rows) await processRow(ctx, spec, row, cols, tv);
  tv.workspaceRows = cols.has("workspaceId") ? await countWorkspaceRows(ctx.target, spec.target, ctx.workspaceId) : null;
  if (tv.fileNotChecked > 0) {
    tv.findings.push({
      table: spec.label ?? spec.target,
      id: null,
      field: "file",
      kind: "not-checked",
      source: null,
      target: null,
      note: tv.fileNotChecked + " file reference(s) not checked: no files source",
    });
  }
  tv.findings.push(...compareCounts(tv), ...idNumberJsonFinding(tv));
  return tv;
}
