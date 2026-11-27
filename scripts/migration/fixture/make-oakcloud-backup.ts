import { join } from "node:path";
import { makeFixtureBackup } from "./backup/make-fixture-backup";
import { resolveBackupPassword } from "./backup/resolve-backup-password";
import { readFixtureUrls } from "./lib/fixture-config";
import { readFixtureSourceKey } from "./lib/fixture-source-key";
import { TMP_DIR } from "./lib/fixture-paths";
import { openClient } from "./lib/open-client";

// Usage: npx tsx scripts/migration/fixture/make-oakcloud-backup.ts
// Reads oakcloud_fixture (127.0.0.1:5434) and writes .tmp/fixture.oakbackup. FIXTURE_BACKUP_PASSWORD sets the password.
async function main(): Promise<void> {
  const { fixtureUrl } = readFixtureUrls();
  const keyText = await readFixtureSourceKey();
  const password = resolveBackupPassword(process.env, TMP_DIR);
  const client = await openClient(fixtureUrl);
  try {
    const result = await makeFixtureBackup({
      client,
      keyText,
      password,
      uploadRoot: join(TMP_DIR, "uploads"),
      outPath: join(TMP_DIR, "fixture.oakbackup"),
      workDir: join(TMP_DIR, "backup-work"),
    });
    console.log("Wrote " + result.outPath + ": " + result.tables + " tables, " + result.rows + " rows, " + result.files + " files, " + result.lockedSecrets + " locked secrets.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error("make-oakcloud-backup failed: " + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
});
