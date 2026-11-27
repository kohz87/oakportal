import { coerceBackupValue } from "./coerce-backup-value";
import type { SourceValueKind } from "./source-value-kind";

// Coerces the listed columns of one row (already seen under today's column names, see viewBackupRow). A column the row lacks is an error.
export function coerceRow(
  raw: Record<string, unknown>,
  columns: string[],
  kinds: Record<string, SourceValueKind>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const column of columns) {
    const kind = kinds[column];
    if (kind === undefined) throw new Error("The backup source has no column kind for " + column);
    if (!(column in raw)) throw new Error("A backup row has no column " + column);
    out[column] = coerceBackupValue(raw[column], kind);
  }
  return out;
}
