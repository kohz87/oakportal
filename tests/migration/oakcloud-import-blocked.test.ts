import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeOakcloudArchive } from "../../scripts/migration/fixture/backup/archive-writer";
import { buildBackupManifest } from "../../scripts/migration/fixture/backup/build-backup-manifest";
import { runOakcloudImport } from "../../scripts/migration/migrate/run-oakcloud-import";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const PASSWORD = "made-up-blocked-password-1";
let dir = "";
let staging = "";
let backup = "";

describe("runOakcloudImport refusals", () => {
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "made-up-test-encryption-key-0123456789abcdef";
    dir = mkdtempSync(join(tmpdir(), "oakimport-blocked-"));
    staging = join(dir, "staging");
    backup = join(dir, "future.oakbackup");
    const manifest = buildBackupManifest({
      backupId: "future-1",
      name: "Backup from a newer Oakcloud",
      createdAt: "2026-11-27T00:00:00.000Z",
      migrations: ["20991231000000_future_change"],
      workspaces: [{ id: "kl_1", name: "Kopi Lane Holdings" }],
      tables: [],
      files: [],
      lockedSecrets: 0,
    });
    await writeOakcloudArchive(backup, PASSWORD, [{ name: "manifest.json", data: Buffer.from(JSON.stringify(manifest)) }]);
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("reports a migration the map does not know as a blocker by name and imports nothing", async () => {
    const report = await runOakcloudImport({ backupPath: backup, password: PASSWORD, dryRun: false, stagingRoot: staging });
    expect(report.schemaCheck.ok).toBe(false);
    expect(report.schemaCheck.unknownMigrations).toEqual(["20991231000000_future_change"]);
    expect(report.blockers.join(" ")).toContain("20991231000000_future_change");
    expect(report.workspaces.map((w) => w.id)).toEqual(["kl_1"]);
    expect(report.workspaces[0].modules).toEqual([]);
    expect(report.workspaces[0].verify).toBeUndefined();
    expect(readdirSync(staging)).toEqual([]);
  });

  it("throws on a wrong password and leaves no staging folder", async () => {
    await expect(runOakcloudImport({ backupPath: backup, password: "wrong", dryRun: true, stagingRoot: staging })).rejects.toThrow();
    expect(readdirSync(staging)).toEqual([]);
  });
});
