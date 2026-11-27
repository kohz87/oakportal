import type { ColumnDefault } from "./migration-change";

// Where one column of a read comes from in the backup. source is null when the backup does not have the column: it is then
// filled with fallback, as Postgres would have filled the rows that existed when the migration added it.
export interface ColumnSource {
  column: string;
  source: string | null;
  fallback: ColumnDefault;
}
