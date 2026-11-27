import { KNOWN_OAKCLOUD_MIGRATIONS } from "../source/backup/known-oakcloud-migrations";
import { findSchemaInconsistencies } from "./find-schema-inconsistencies";

export interface SchemaCheck {
  ok: boolean;
  unknownMigrations: string[];
  missingMigrations: string[];
  /** Ways the backup contradicts its own migration list (see findSchemaInconsistencies). Any of them blocks the import. */
  inconsistencies: string[];
}

// Compares the migrations a backup lists with the ones the column map was generated for. A migration the map does not know
// (a newer Oakcloud) makes the check fail: its columns would be guessed. A known migration the backup lacks (an older
// Oakcloud) is only noted by the caller as a warning, provided the backup's list holds together: a damaged or crafted list
// (the first update missing, a gap in the middle, tables or columns that a missing update would have created) fails too,
// because the importer would otherwise read real data as "not there yet".
export function checkOakcloudSchema(
  backupMigrations: readonly string[],
  known: readonly string[] = KNOWN_OAKCLOUD_MIGRATIONS,
  tables?: ReadonlyMap<string, readonly string[]>,
): SchemaCheck {
  const have = new Set(backupMigrations);
  const knownSet = new Set(known);
  const unknownMigrations = [...have].filter((name) => !knownSet.has(name)).sort();
  const missingMigrations = known.filter((name) => !have.has(name));
  const inconsistencies = findSchemaInconsistencies(backupMigrations, known, tables);
  return { ok: unknownMigrations.length === 0 && inconsistencies.length === 0, unknownMigrations, missingMigrations, inconsistencies };
}
