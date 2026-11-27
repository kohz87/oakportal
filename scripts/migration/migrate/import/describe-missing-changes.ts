import type { FullBackupManifest } from "@/server/migration-import/oakcloud-backup/manifest-schema";
import { MIGRATION_CHANGES } from "../source/backup/migration-changes";
import type { MigrationChange } from "../source/backup/migration-change";
import { SOURCE_COLUMN_KINDS } from "../source/backup/source-column-types";

// Report warnings for what the Oakcloud updates a backup lacks rename or drop. What they create or add is reported when it is
// read (see readBackupTable). A rename is followed (the older name is read as the new one); a drop is listed only when the
// backup still holds the table or column and today's Oakcloud no longer has it: it is not imported.
export function describeMissingChanges(
  manifest: FullBackupManifest,
  missing: readonly string[],
  changes: Record<string, MigrationChange> = MIGRATION_CHANGES,
): string[] {
  const lines: string[] = [];
  const inBackup = new Map(manifest.tables.map((table) => [table.name, table.columns]));
  for (const name of missing) {
    const change = Object.prototype.hasOwnProperty.call(changes, name) ? changes[name] : undefined;
    if (change === undefined) continue;
    const renamed = [
      ...change.renamesTables.map((r) => "table " + r.from + " to " + r.to),
      ...change.renamesColumns.map((r) => "column " + r.table + "." + r.from + " to " + r.to),
    ];
    if (renamed.length > 0) lines.push("Oakcloud update " + name + " renames " + renamed.join(", ") + "; this backup's older names are read as the new ones.");
    const dropped = [
      ...change.dropsTables.filter((t) => inBackup.has(t) && !(t in SOURCE_COLUMN_KINDS)).map((t) => "table " + t),
      ...Object.entries(change.dropsColumns).flatMap(([t, columns]) =>
        columns.filter((c) => inBackup.get(t)?.includes(c) === true && !(c in (SOURCE_COLUMN_KINDS[t] ?? {}))).map((c) => "column " + t + "." + c),
      ),
    ];
    if (dropped.length > 0) lines.push("Oakcloud update " + name + " drops " + dropped.join(", ") + ", which this backup still has; they are not imported.");
  }
  return lines;
}
