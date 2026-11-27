import type { MigrationChange } from "../migrate/source/backup/migration-change";

// True when a migration changes no table or column.
export function isEmptyChange(change: MigrationChange): boolean {
  return (
    change.createsTables.length === 0 &&
    change.renamesColumns.length === 0 &&
    change.renamesTables.length === 0 &&
    change.dropsTables.length === 0 &&
    Object.keys(change.addsColumns).length === 0 &&
    Object.keys(change.dropsColumns).length === 0
  );
}
