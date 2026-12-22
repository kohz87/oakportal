import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeFixtureBackup } from "../../../scripts/migration/fixture/backup/make-fixture-backup";
import { readFixtureSourceKey } from "../../../scripts/migration/fixture/lib/fixture-source-key";
import { TMP_DIR } from "../../../scripts/migration/fixture/lib/fixture-paths";
import { openClient } from "../../../scripts/migration/fixture/lib/open-client";
import { createBackupSourcePort } from "../../../scripts/migration/migrate/source/backup/backup-source-port";
import { SOURCE_COLUMN_KINDS } from "../../../scripts/migration/migrate/source/backup/source-column-types";
import { createPgSourcePort } from "../../../scripts/migration/migrate/source/pg-source-port";
import { openSourceConnection } from "../../../scripts/migration/migrate/source/source-connection";
import type { SourcePort, TableRead } from "../../../scripts/migration/migrate/source/source-port";
import { fixtureSecretColumnsFor } from "../../../scripts/migration/fixture/backup/fixture-secret-columns";
import { assertSafeSourceUrl } from "../../../scripts/migration/migrate/source/source-url-guard";
import { openOakcloudBackup } from "@/server/migration-import/oakcloud-backup/open-oakcloud-backup";
import { readAvailableFixtureUrl } from "./fixture-available";
import { tablesCoveringKinds } from "./kind-coverage";
import { makeScratchDirs } from "./scratch-dir";

const scratchDir = makeScratchDirs();

// Rows in one canonical order (by their JSON text), so the two sources compare value for value.
function canonical(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return [...rows].sort((a, b) => {
    const x = JSON.stringify(a);
    const y = JSON.stringify(b);
    return x < y ? -1 : x > y ? 1 : 0;
  });
}

const fixtureUrl = await readAvailableFixtureUrl();
const PASSWORD = "made-up-parity-password-1";

describe.skipIf(fixtureUrl === null)("backup source rows match the pg fixture source", () => {
  let dir = "";
  let backup: SourcePort;
  let pg: SourcePort;

  beforeAll(async () => {
    dir = scratchDir();
    const client = await openClient(fixtureUrl ?? "");
    try {
      await makeFixtureBackup({
        client,
        keyText: await readFixtureSourceKey(),
        password: PASSWORD,
        uploadRoot: join(TMP_DIR, "uploads"),
        outPath: join(dir, "fixture.oakbackup"),
        workDir: join(dir, "work"),
      });
    } finally {
      await client.end();
    }
    const handle = await openOakcloudBackup(join(dir, "fixture.oakbackup"), PASSWORD, { stagingRoot: join(dir, "staging") });
    backup = createBackupSourcePort(handle);
    pg = createPgSourcePort(await openSourceConnection(assertSafeSourceUrl(fixtureUrl ?? "", {})), await readFixtureSourceKey());
  });

  afterAll(async () => {
    await backup?.close();
    await pg?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  // Connector secrets differ on purpose: the backup holds them unlocked, the live database holds Oakcloud's ciphertext.
  // Both must open to the same plain text.
  it("opens connector secrets to the same plain text", async () => {
    const columns = ["id", "credentials"];
    const fromPg = await pg.readTable({ table: "connectors", columns });
    const fromBackup = await backup.readTable({ table: "connectors", columns });
    const plainFromBackup = new Map(fromBackup.map((row) => [String(row.id), backup.openSecret(String(row.credentials))]));
    const plainFromPg = fromPg.map((row) => [String(row.id), pg.openSecret(String(row.credentials))]);
    expect(plainFromPg.length).toBeGreaterThan(0);
    expect(plainFromPg).toStrictEqual(plainFromPg.map(([id]) => [id, plainFromBackup.get(id)]));
  });

  // The filters the engine uses (tenant, tenant-or-null, equality, null checks, sort) must select the same rows, in the same order.
  it("applies tenant, null, equality and sort filters as the pg source does", async () => {
    const secrets = new Set(fixtureSecretColumnsFor("connectors"));
    const columns = Object.keys(SOURCE_COLUMN_KINDS.connectors).filter((column) => !secrets.has(column));
    const tenantCol = columns.find((column) => /workspace/i.test(column)) ?? "";
    const enabledCol = columns.find((column) => /enabled/i.test(column)) ?? "";
    const deletedCol = columns.find((column) => /deleted/i.test(column)) ?? "";
    const everything = await pg.readTable({ table: "connectors", columns });
    const tenantId = String(everything.find((row) => row[tenantCol] !== null)?.[tenantCol]);
    const reads: TableRead[] = [
      { table: "connectors", columns, tenant: { column: tenantCol, tenantId, orNull: false }, orderBy: ["id"] },
      { table: "connectors", columns, tenant: { column: tenantCol, tenantId, orNull: true }, orderBy: ["id"] },
      { table: "connectors", columns, equals: { [enabledCol]: true }, orderBy: ["id"] },
      { table: "connectors", columns, isNull: [tenantCol], orderBy: ["id"] },
      { table: "connectors", columns, notNull: [deletedCol], orderBy: ["id"] },
    ];
    expect(everything.length).toBeGreaterThan(1);
    for (const read of reads) {
      expect(await backup.readTable(read)).toStrictEqual(await pg.readTable(read));
    }
  });

  // Ordered, not canonical: the engine's unique claiming and duplicate handling depend on read order.
  for (const table of tablesCoveringKinds()) {
    if (!Object.hasOwn(SOURCE_COLUMN_KINDS[table], "id")) continue;
    it("orders " + table + " rows by id as the pg source does", async () => {
      const columns = Object.keys(SOURCE_COLUMN_KINDS[table]);
      const read: TableRead = { table, columns, orderBy: ["id"] };
      expect(await backup.readTable(read)).toStrictEqual(await pg.readTable(read));
    });
  }

  for (const table of tablesCoveringKinds()) {
    it("matches the pg fixture rows for " + table, async () => {
      const columns = Object.keys(SOURCE_COLUMN_KINDS[table]);
      const fromPg = await pg.readTable({ table, columns });
      const fromBackup = await backup.readTable({ table, columns });
      expect(canonical(fromBackup)).toStrictEqual(canonical(fromPg));
    });
  }
});
