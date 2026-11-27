import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Client } from "pg";
import { fullBackupManifestSchema } from "@/server/migration-import/oakcloud-backup/manifest-schema";
import type { ArchiveEntry } from "./archive-entry";
import { writeOakcloudArchive } from "./archive-writer";
import { buildBackupManifest } from "./build-backup-manifest";
import { dumpFixtureTable } from "./dump-fixture-table";
import { listFixtureFiles } from "./list-fixture-files";
import { listFixtureTables } from "./list-fixture-tables";
import { olderBackupShape } from "./older-backup-shape";
import { readFixtureMigrations } from "./read-fixture-migrations";
import { readFixtureWorkspaces } from "./read-fixture-workspaces";

export interface FixtureBackupOptions {
  client: Client;
  /** The fixture's made-up ENCRYPTION_KEY text, used to unlock connector secrets. */
  keyText: string;
  password: string;
  uploadRoot: string;
  outPath: string;
  /** Scratch folder for the table dumps; removed when done. */
  workDir: string;
  backupId?: string;
  name?: string;
  /** Makes the backup look like one from an Oakcloud without these migrations: it lists no such migration and has none of the tables and columns they add. */
  omitMigrations?: readonly string[];
  /** Tables to leave out although no migration explains it (a damaged or mismatched backup). */
  omitTables?: readonly string[];
}

export interface FixtureBackupResult {
  outPath: string;
  tables: number;
  rows: number;
  files: number;
  lockedSecrets: number;
}

// Builds a made-up .oakbackup from oakcloud_fixture in Oakcloud's format: db/<table>.jsonl, files/<key>, then manifest.json last.
export async function makeFixtureBackup(options: FixtureBackupOptions): Promise<FixtureBackupResult> {
  const dbDir = join(options.workDir, "db");
  mkdirSync(dbDir, { recursive: true });
  try {
    const older = olderBackupShape(options.omitMigrations ?? []);
    const tables = (await listFixtureTables(options.client)).filter((table) => !older.omitTables.has(table.name) && !(options.omitTables ?? []).includes(table.name));
    const dumped: Array<{ name: string; columns: string[]; rows: number }> = [];
    let lockedSecrets = 0;
    for (const table of tables) {
      const omitted = older.omitColumns.get(table.name) ?? [];
      const dump = await dumpFixtureTable(options.client, table.name, join(dbDir, table.name + ".jsonl"), options.keyText, omitted);
      dumped.push({ name: table.name, columns: table.columns.filter((column) => !omitted.includes(column)), rows: dump.rows });
      lockedSecrets += dump.lockedSecrets;
    }
    const files = listFixtureFiles(options.uploadRoot);
    const manifest = buildBackupManifest({
      backupId: options.backupId ?? "fixture-backup-0001",
      name: options.name ?? "Made-up fixture backup",
      createdAt: new Date().toISOString(),
      migrations: (await readFixtureMigrations(options.client)).filter((name) => !(options.omitMigrations ?? []).includes(name)),
      workspaces: await readFixtureWorkspaces(options.client),
      tables: dumped,
      files: files.map(({ key, size, contentType, sha256 }) => ({ key, size, contentType, sha256 })),
      lockedSecrets,
    });
    fullBackupManifestSchema.parse(manifest);
    const entries: ArchiveEntry[] = [
      ...dumped.map((table): ArchiveEntry => ({ name: "db/" + table.name + ".jsonl", data: join(dbDir, table.name + ".jsonl") })),
      ...files.map((file): ArchiveEntry => ({ name: "files/" + file.key, data: file.path })),
    ];
    const manifestPath = join(options.workDir, "manifest.json");
    writeFileSync(manifestPath, JSON.stringify(manifest));
    entries.push({ name: "manifest.json", data: join(options.workDir, "manifest.json") });
    mkdirSync(dirname(options.outPath), { recursive: true });
    await writeOakcloudArchive(options.outPath, options.password, entries);
    return {
      outPath: options.outPath,
      tables: dumped.length,
      rows: manifest.totals.rows,
      files: files.length,
      lockedSecrets,
    };
  } finally {
    rmSync(options.workDir, { recursive: true, force: true });
  }
}
