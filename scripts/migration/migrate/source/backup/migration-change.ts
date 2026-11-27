// What one Oakcloud migration does to the tables a backup carries. Read from its migration.sql by the column-map generator.
// A default is the value an added column gets for the rows that already exist: a literal, a parsed JSON value ('[]'::jsonb
// is the array []), an empty array (ARRAY[]::TEXT[] is []), or { "$now": true } for CURRENT_TIMESTAMP and now() (the import time).
// null means no default (rows read as null).
export type ColumnDefault = string | number | boolean | null | ColumnDefault[] | { [key: string]: ColumnDefault };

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
  /** Table -> added columns the migration also fills from other data (an UPDATE, or SET NOT NULL after adding with no default).
   *  A backup without the migration holds no such values, so these are never read from a fallback where they matter. */
  backfills?: Record<string, string[]>;
  /** Table -> added NOT NULL columns whose default is an expression the importer cannot evaluate. */
  unfillable?: Record<string, string[]>;
}
