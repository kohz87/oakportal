import type { ColumnDefault } from "./migration-change";

// Where a table or column of today's Oakcloud sits in a backup made before some migrations.
export interface SourceTrace {
  /** The table's name in the backup (it can have been renamed by a missing migration). */
  table: string;
  /** The column's name in the backup, or null when a table was asked about. */
  column: string | null;
  /** The missing migration that creates the table (the table is then not in the backup), or null. */
  tableCreatedBy: string | null;
  /** The missing migration that adds the column to a table that existed (the column is then not in the backup), or null. */
  columnAddedBy: string | null;
  /** What rows that already existed get in an added column. */
  columnDefault: ColumnDefault;
  /** The migration that adds the column also fills it from other data, so a default is not what Oakcloud would hold. */
  columnBackfilled: boolean;
  /** The added column is NOT NULL with a default the importer cannot evaluate. */
  columnUnfillable: boolean;
}

// The migrations a backup lacks (an older Oakcloud) and what they change, asked one table or column at a time.
export interface GapPlan {
  readonly missing: readonly string[];
  trace(table: string, column: string | null): SourceTrace;
}
