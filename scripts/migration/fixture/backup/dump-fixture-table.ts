import { writeFileSync } from "node:fs";
import type { Client } from "pg";
import { fixtureSecretColumnsFor } from "./fixture-secret-columns";
import { unlockFixtureSecret } from "./unlock-fixture-secret";

export interface DumpedTable {
  rows: number;
  lockedSecrets: number;
}

// Writes one table as JSON lines, one row_to_json object per line. Secret columns are unlocked with the fixture key.
// omitColumns leaves columns out of every row (a backup from an older Oakcloud).
export async function dumpFixtureTable(
  client: Client,
  table: string,
  filePath: string,
  keyText: string,
  omitColumns: readonly string[] = [],
): Promise<DumpedTable> {
  const result = await client.query<{ row: string }>(
    "SELECT row_to_json(t)::text AS row FROM " + '"' + table.replace(/"/g, '""') + '"' + " t",
  );
  const secrets = fixtureSecretColumnsFor(table);
  let lockedSecrets = 0;
  const lines = result.rows.map(({ row }) => {
    if (secrets.length === 0 && omitColumns.length === 0) return row;
    const parsed = JSON.parse(row) as Record<string, unknown>;
    for (const column of omitColumns) delete parsed[column];
    for (const column of secrets) {
      const unlocked = unlockFixtureSecret(parsed[column], keyText);
      parsed[column] = unlocked.value;
      if (unlocked.locked) lockedSecrets += 1;
    }
    return JSON.stringify(parsed);
  });
  writeFileSync(filePath, lines.map((line) => line + "\n").join(""));
  return { rows: lines.length, lockedSecrets };
}
