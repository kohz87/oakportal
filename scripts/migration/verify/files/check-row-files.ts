import type { MigrationContext } from "../../migrate/context/types";
import type { SourceRow, TableSpec } from "../../migrate/engine/types";
import { checkFileRule, type FileOutcome } from "./check-file-rule";

// Every file reference of one row, checked in the order the spec lists them.
export async function checkRowFiles(
  ctx: MigrationContext,
  spec: TableSpec,
  row: SourceRow,
  target: Record<string, unknown>,
  rowId: string,
): Promise<FileOutcome[]> {
  const outcomes: FileOutcome[] = [];
  for (const rule of spec.files ?? []) {
    outcomes.push(await checkFileRule(ctx, rule, row, target, spec.target, rowId));
  }
  return outcomes;
}
