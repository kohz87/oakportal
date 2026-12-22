import "./../integration/load-test-env";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeFixtureBackup } from "../../scripts/migration/fixture/backup/make-fixture-backup";
import { TMP_DIR } from "../../scripts/migration/fixture/lib/fixture-paths";
import { readFixtureSourceKey } from "../../scripts/migration/fixture/lib/fixture-source-key";
import { openClient } from "../../scripts/migration/fixture/lib/open-client";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../scripts/migration/migrate/source/backup/known-oakcloud-migrations";
import { runOakcloudImport } from "../../scripts/migration/migrate/run-oakcloud-import";
import { readAvailableFixtureUrl } from "./oakcloud-backup/fixture-available";
import { makeScratchDirs } from "./oakcloud-backup/scratch-dir";
import { holdFixtureLock } from "../helpers/with-fixture-lock";

const scratchDir = makeScratchDirs();
holdFixtureLock();

const fixtureUrl = await readAvailableFixtureUrl();
const PASSWORD = "made-up-older-import-password-1";

async function makeBackup(dir: string, name: string, options: { omitMigrations?: string[]; omitTables?: string[] }): Promise<string> {
  const client = await openClient(fixtureUrl ?? "");
  try {
    const outPath = join(dir, name);
    await makeFixtureBackup({
      client,
      keyText: await readFixtureSourceKey(),
      password: PASSWORD,
      uploadRoot: join(TMP_DIR, "uploads"),
      outPath,
      workDir: join(dir, "work-" + name),
      ...options,
    });
    return outPath;
  } finally {
    await client.end();
  }
}

// Dry runs only: they read the backup and the test database and write nothing.
describe.skipIf(fixtureUrl === null)("an older Oakcloud backup imports with warnings", () => {
  let dir = "";
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "made-up-test-encryption-key-0123456789abcdef";
    dir = scratchDir();
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("reads the tables and columns of the last 2 migrations as empty and says so", async () => {
    const lastTwo = KNOWN_OAKCLOUD_MIGRATIONS.slice(-2);
    const backup = await makeBackup(dir, "older.oakbackup", { omitMigrations: lastTwo });
    const report = await runOakcloudImport({ backupPath: backup, password: PASSWORD, dryRun: true, stagingRoot: join(dir, "staging") });
    expect(report.blockers).toEqual([]);
    expect(report.schemaCheck.missingMigrations).toEqual(lastTwo);
    const warnings = report.warnings.join("\n");
    expect(warnings).toContain("Table document_template_presets is created by Oakcloud update 20261119130000_document_template_presets");
    expect(warnings).toContain("Table document_template_preset_items is created by Oakcloud update 20261119130000_document_template_presets");
  });

  it("stops with a blocker that names the table when a table is missing and no migration explains it", async () => {
    const backup = await makeBackup(dir, "damaged.oakbackup", { omitTables: ["document_template_presets"] });
    const report = await runOakcloudImport({ backupPath: backup, password: PASSWORD, dryRun: true, stagingRoot: join(dir, "staging") });
    expect(report.schemaCheck.missingMigrations).toEqual([]);
    const blockers = report.blockers.join("\n");
    expect(blockers).toContain("no table document_template_presets");
    expect(blockers).toContain("does not match");
  });
});
