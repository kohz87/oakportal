import { join } from "node:path";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../migrate/source/backup/known-oakcloud-migrations";
import { makeFixtureBackup } from "./backup/make-fixture-backup";
import { resolveBackupPassword } from "./backup/resolve-backup-password";
import { readFixtureUrls } from "./lib/fixture-config";
import { readFixtureSourceKey } from "./lib/fixture-source-key";
import { TMP_DIR } from "./lib/fixture-paths";
import { openClient } from "./lib/open-client";

// Usage: npx tsx scripts/migration/fixture/make-oakcloud-backup.ts [--older <n>] [--out <file>]
// --older n makes the backup look like one from an Oakcloud n migrations older (it lacks what the last n migrations add). --out names the file (default .tmp/fixture.oakbackup).
// Reads oakcloud_fixture (127.0.0.1:5434) and writes .tmp/fixture.oakbackup. FIXTURE_BACKUP_PASSWORD sets the password.
async function main(): Promise<void> {
  const { fixtureUrl } = readFixtureUrls();
  const keyText = await readFixtureSourceKey();
  const password = resolveBackupPassword(process.env, TMP_DIR);
  const args = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const older = Number(flag("--older") ?? "0");
  if (!Number.isInteger(older) || older < 0) throw new Error("--older takes a whole number");
  const client = await openClient(fixtureUrl);
  try {
    const result = await makeFixtureBackup({
      client,
      keyText,
      password,
      uploadRoot: join(TMP_DIR, "uploads"),
      outPath: flag("--out") ?? join(TMP_DIR, "fixture.oakbackup"),
      omitMigrations: older === 0 ? [] : KNOWN_OAKCLOUD_MIGRATIONS.slice(-older),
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
