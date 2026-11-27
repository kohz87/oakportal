import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { MigrationChange } from "../migrate/source/backup/migration-change";
import { isEmptyChange } from "./is-empty-change";
import { parseMigrationSql } from "./parse-migration-sql";

// Name -> what the migration does, for each migration folder (in the given order) whose migration.sql changes a table or column.
export function readMigrationChanges(migrationsDir: string, names: string[]): Record<string, MigrationChange> {
  const out: Record<string, MigrationChange> = {};
  for (const name of names) {
    const file = join(migrationsDir, name, "migration.sql");
    if (!existsSync(file)) continue;
    const change = parseMigrationSql(readFileSync(file, "utf8"));
    if (!isEmptyChange(change)) out[name] = change;
  }
  return out;
}
