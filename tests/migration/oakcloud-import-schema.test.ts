import { describe, expect, it } from "vitest";
import { checkOakcloudSchema } from "../../scripts/migration/migrate/import/check-oakcloud-schema";
import { startReport } from "../../scripts/migration/migrate/import/start-report";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../scripts/migration/migrate/source/backup/known-oakcloud-migrations";
import { buildBackupManifest } from "../../scripts/migration/fixture/backup/build-backup-manifest";

const KNOWN = ["20260101_a", "20260102_b", "20260103_c"];

describe("checkOakcloudSchema", () => {
  it("passes when the backup lists exactly the known migrations", () => {
    expect(checkOakcloudSchema(KNOWN, KNOWN)).toEqual({ ok: true, unknownMigrations: [], missingMigrations: [], inconsistencies: [] });
  });

  it("fails and names a migration the map does not know", () => {
    const check = checkOakcloudSchema([...KNOWN, "20991231_future", "20991230_other"], KNOWN);
    expect(check.ok).toBe(false);
    expect(check.unknownMigrations).toEqual(["20991230_other", "20991231_future"]);
  });

  it("only notes a known migration the backup lacks", () => {
    const check = checkOakcloudSchema(["20260101_a"], KNOWN);
    expect(check).toEqual({ ok: true, unknownMigrations: [], missingMigrations: ["20260102_b", "20260103_c"], inconsistencies: [] });
  });

  it("uses the recorded Oakcloud migrations by default", () => {
    expect(KNOWN_OAKCLOUD_MIGRATIONS.length).toBeGreaterThan(50);
    expect(checkOakcloudSchema(KNOWN_OAKCLOUD_MIGRATIONS).ok).toBe(true);
    expect(checkOakcloudSchema([...KNOWN_OAKCLOUD_MIGRATIONS, "20991231_future"]).ok).toBe(false);
  });
});

describe("startReport", () => {
  const manifest = buildBackupManifest({
    backupId: "b1",
    name: "Kopi Lane backup",
    createdAt: "2026-11-27T00:00:00.000Z",
    migrations: [],
    workspaces: [{ id: "w1", name: "Kopi Lane Holdings" }],
    tables: [],
    files: [],
    lockedSecrets: 2,
  });

  it("makes an unknown migration a blocker that lists it by name, and a missing one a warning", () => {
    const blocked = startReport(manifest, true, checkOakcloudSchema(["20991231_future"], KNOWN));
    expect(blocked.blockers.join(" ")).toContain("20991231_future");
    expect(blocked.schemaCheck.ok).toBe(false);
    const older = startReport(manifest, false, checkOakcloudSchema(KNOWN.slice(0, 1), KNOWN));
    expect(older.blockers).toEqual([]);
    expect(older.warnings.join(" ")).toContain("2 Oakcloud update(s)");
    expect(older.warnings.join(" ")).toContain("2 connector secret(s)");
  });
});
