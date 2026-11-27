import type { OakcloudBackupHandle } from "@/server/migration-import/oakcloud-backup/backup-handle";
import { buildBackupManifest } from "../../../scripts/migration/fixture/backup/build-backup-manifest";

export interface FakeTable {
  name: string;
  columns: string[];
  rows: Record<string, unknown>[];
}

// A backup handle over rows held in memory, for tests of what the backup source does with a table or column that is not there.
export function fakeBackupHandle(migrations: readonly string[], tables: FakeTable[]): OakcloudBackupHandle {
  const manifest = buildBackupManifest({
    backupId: "fake-1",
    name: "Made-up older backup",
    createdAt: "2026-11-27T00:00:00.000Z",
    migrations: [...migrations],
    workspaces: [{ id: "tn_1", name: "Kopi Lane Holdings" }],
    tables: tables.map((t) => ({ name: t.name, columns: t.columns, rows: t.rows.length })),
    files: [],
    lockedSecrets: 0,
  });
  return {
    manifest,
    async *readTableRows(table) {
      for (const row of tables.find((t) => t.name === table)?.rows ?? []) yield { ...row };
    },
    readFileBytes: () => Promise.reject(new Error("no files")),
    dispose: () => Promise.resolve(),
  };
}
