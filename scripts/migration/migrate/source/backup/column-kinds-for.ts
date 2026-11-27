import { SOURCE_COLUMN_KINDS } from "./source-column-types";
import type { SourceValueKind } from "./source-value-kind";

// The column kinds of one Oakcloud table. A table the generated map does not know is an error, never a guess.
export function columnKindsFor(table: string): Record<string, SourceValueKind> {
  const kinds = Object.prototype.hasOwnProperty.call(SOURCE_COLUMN_KINDS, table) ? SOURCE_COLUMN_KINDS[table] : undefined;
  if (kinds === undefined) throw new Error("The backup source has no column map for table " + table);
  return kinds;
}
