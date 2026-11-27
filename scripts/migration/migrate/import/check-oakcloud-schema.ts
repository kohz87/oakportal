import { KNOWN_OAKCLOUD_MIGRATIONS } from "../source/backup/known-oakcloud-migrations";

export interface SchemaCheck {
  ok: boolean;
  unknownMigrations: string[];
  missingMigrations: string[];
}

// Compares the migrations a backup lists with the ones the column map was generated for. A migration the map does not know
// (a newer Oakcloud) makes the check fail: its columns would be guessed. A known migration the backup lacks (an older
// Oakcloud) is only noted by the caller as a warning.
export function checkOakcloudSchema(
  backupMigrations: readonly string[],
  known: readonly string[] = KNOWN_OAKCLOUD_MIGRATIONS,
): SchemaCheck {
  const have = new Set(backupMigrations);
  const knownSet = new Set(known);
  const unknownMigrations = [...have].filter((name) => !knownSet.has(name)).sort();
  const missingMigrations = known.filter((name) => !have.has(name));
  return { ok: unknownMigrations.length === 0, unknownMigrations, missingMigrations };
}
