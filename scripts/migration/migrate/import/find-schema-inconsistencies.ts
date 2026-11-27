import { MIGRATION_CHANGES } from "../source/backup/migration-changes";
import type { MigrationChange } from "../source/backup/migration-change";

// Migration lists that real Oakcloud histories are known to apply out of name order. None today.
const OUT_OF_ORDER_OK: ReadonlySet<string> = new Set();

// Checks that a backup's own migration list is believable before the importer trusts it to explain what is missing:
//  - the first migration (the one that creates the base tables) is listed;
//  - the migrations it lists are a prefix of the known list (a real older backup lacks only the newest ones);
//  - no table a missing migration creates is in the backup, unless an earlier migration created it too (then it is the older,
//    different table of that name: a table dropped and created again is not read from a backup before the re-creation);
//  - no column a missing migration adds is in the backup (checked when the backup's tables are given).
// Each line names migrations and tables only.
export function findSchemaInconsistencies(
  backupMigrations: readonly string[],
  known: readonly string[],
  tables: ReadonlyMap<string, readonly string[]> | undefined,
  changes: Record<string, MigrationChange> = MIGRATION_CHANGES,
): string[] {
  const have = new Set(backupMigrations);
  const out: string[] = [];
  if (known.length > 0 && !have.has(known[0])) out.push("the backup does not list the first Oakcloud update " + known[0] + ", which every backup has");
  const firstMissing = known.findIndex((name) => !have.has(name));
  if (firstMissing >= 0) {
    const gaps = known.slice(firstMissing + 1).filter((name) => have.has(name) && !OUT_OF_ORDER_OK.has(name));
    if (gaps.length > 0) out.push("the backup lists " + gaps.length + " update(s) after " + known[firstMissing] + ", which it lacks; an older Oakcloud lacks only its newest updates (" + gaps.slice(0, 3).join(", ") + (gaps.length > 3 ? ", ..." : "") + ")");
  }
  known.forEach((name, index) => {
    if (have.has(name)) return;
    const change = Object.hasOwn(changes, name) ? changes[name] : undefined;
    if (change === undefined) return;
    for (const table of change.createsTables) {
      const earlier = known.slice(0, index).some((other) => Object.hasOwn(changes, other) && changes[other].createsTables.includes(table));
      if (earlier) out.push("table " + table + " is created again by update " + name + ", which the backup lacks; the backup's older table of that name would be read as the new one");
      else if (tables?.has(table)) out.push("the backup holds table " + table + ", but update " + name + " creates it and the backup does not list that update");
    }
    for (const [table, columns] of Object.entries(change.addsColumns)) {
      const held = tables?.get(table);
      if (held === undefined) continue;
      for (const column of Object.keys(columns)) {
        if (held.includes(column)) out.push("the backup table " + table + " holds column " + column + ", but update " + name + " adds it and the backup does not list that update");
      }
    }
  });
  return out;
}
