import { describe, expect, it } from "vitest";
import { createBackupSourcePort } from "../../../scripts/migration/migrate/source/backup/backup-source-port";
import { createGapPlan } from "../../../scripts/migration/migrate/source/backup/create-gap-plan";
import { KNOWN_OAKCLOUD_MIGRATIONS } from "../../../scripts/migration/migrate/source/backup/known-oakcloud-migrations";
import type { MigrationChange } from "../../../scripts/migration/migrate/source/backup/migration-change";
import { fakeBackupHandle } from "./fake-backup-handle";

const OLDER = KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -2);
const PRESET_READ = { table: "document_template_presets", columns: ["id", "name", "version"], orderBy: ["id"] };
const CONTACT_COLUMNS = ["id", "tenantId", "fullName"];

describe("the backup source over a backup from an older Oakcloud", () => {
  it("reads a table that a missing migration creates as empty and names the table and migration", async () => {
    const source = createBackupSourcePort(fakeBackupHandle(OLDER, []));
    expect(await source.readTable(PRESET_READ)).toEqual([]);
    expect([...(source.notices ?? [])]).toEqual([
      "Table document_template_presets is created by Oakcloud update 20261119130000_document_template_presets, which this backup does not have; it is read as empty.",
    ]);
  });

  it("reads a column that a missing migration adds as its default, and as null when it has none", async () => {
    const tables = [
      { name: "document_template_presets", columns: ["id", "name"], rows: [{ id: "p2", name: "Annual" }, { id: "p1", name: "Onboarding" }] },
    ];
    // Only the version migration is missing, so the table itself is in the backup.
    const source = createBackupSourcePort(fakeBackupHandle(KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -1), tables));
    expect(await source.readTable(PRESET_READ)).toEqual([
      { id: "p1", name: "Onboarding", version: 1 },
      { id: "p2", name: "Annual", version: 1 },
    ]);
    expect([...(source.notices ?? [])]).toEqual([
      'Column document_template_presets.version is added by Oakcloud update 20261119143000_document_template_preset_version, which this backup does not have; it is read as the default 1.',
    ]);
    const contacts = [{ name: "contacts", columns: CONTACT_COLUMNS, rows: [{ id: "c1", tenantId: "tn_1", fullName: "Mei Ling Tan" }] }];
    const gender = createBackupSourcePort(fakeBackupHandle(KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -5), contacts));
    const rows = await gender.readTable({ table: "contacts", columns: ["id", "gender"], tenant: { column: "tenantId", tenantId: "tn_1", orNull: false } });
    expect(rows).toEqual([{ id: "c1", gender: null }]);
    expect([...(gender.notices ?? [])].join(" ")).toContain("Column contacts.gender is added by Oakcloud update 20261119100000_contact_gender_sentroweb_fuzzy");
  });

  it("fills a column before filtering on it, so a tolerated filter column keeps the rows", async () => {
    const tables = [{ name: "contacts", columns: CONTACT_COLUMNS, rows: [{ id: "c1", tenantId: "tn_1", fullName: "Mei Ling Tan" }] }];
    const source = createBackupSourcePort(fakeBackupHandle(KNOWN_OAKCLOUD_MIGRATIONS.slice(0, -5), tables));
    const rows = await source.readTable({ table: "contacts", columns: ["id"], isNull: ["gender"] });
    expect(rows).toEqual([{ id: "c1" }]);
  });

  it("keeps a table missing without a matching migration a blocker that names the table", async () => {
    const source = createBackupSourcePort(fakeBackupHandle(KNOWN_OAKCLOUD_MIGRATIONS.slice(), []));
    await expect(source.readTable(PRESET_READ)).rejects.toThrow(/no table document_template_presets.*does not match/);
    const other = createBackupSourcePort(fakeBackupHandle(OLDER, []));
    await expect(other.readTable({ table: "contacts", columns: ["id"] })).rejects.toThrow(/no table contacts.*does not match/);
    expect([...(source.notices ?? [])]).toEqual([]);
  });

  it("keeps a column missing without a matching migration a blocker that names the table and column", async () => {
    const tables = [{ name: "document_template_presets", columns: ["id"], rows: [{ id: "p1" }] }];
    const source = createBackupSourcePort(fakeBackupHandle(KNOWN_OAKCLOUD_MIGRATIONS, tables));
    await expect(source.readTable(PRESET_READ)).rejects.toThrow(/table document_template_presets has no column name.*does not match/);
  });

  it("follows a renamed column and table back to their older names", async () => {
    const changes: Record<string, MigrationChange> = {
      "2_rename": {
        createsTables: [],
        addsColumns: {},
        renamesColumns: [{ table: "things", from: "nick", to: "nickname" }],
        renamesTables: [{ from: "old_things", to: "things" }],
        dropsColumns: {},
        dropsTables: [],
      },
    };
    const plan = createGapPlan(["2_rename"], changes);
    expect(plan.trace("things", "nickname")).toMatchObject({ table: "old_things", column: "nick", columnAddedBy: null, tableCreatedBy: null });
    expect(plan.missing).toEqual(["2_rename"]);
  });
});
