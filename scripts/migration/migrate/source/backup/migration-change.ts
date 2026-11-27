// What one Oakcloud migration does to the tables a backup carries. Read from its migration.sql by the column-map generator.
// A default is the literal an added column gets for the rows that already exist (null: none, or not a plain literal).
export type ColumnDefault = string | number | boolean | null;

export interface MigrationChange {
  /** Tables the migration creates. */
  createsTables: string[];
  /** Table -> column -> default, for each column the migration adds to a table that already existed. */
  addsColumns: Record<string, Record<string, ColumnDefault>>;
  renamesColumns: Array<{ table: string; from: string; to: string }>;
  renamesTables: Array<{ from: string; to: string }>;
  /** Table -> columns the migration drops. */
  dropsColumns: Record<string, string[]>;
  dropsTables: string[];
}
