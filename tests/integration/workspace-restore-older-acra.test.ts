import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { BACKUP_MIME_TYPE, MANIFEST_ENTRY } from "@/lib/backup/backup-format";
import { gunzipBytes } from "../helpers/old-backup/gunzip-bytes";
import { gzipBytes } from "../helpers/old-backup/gzip-bytes";
import { buildTarArchive } from "../helpers/old-backup/build-tar-archive";
import { readTarEntries } from "../helpers/old-backup/read-tar-entries";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

// A backup made before the ACRA mirror was left out lists AcraEntity and AcraSyncState. It must still preview and restore, and leave the
// current mirror alone.
const TIMEOUT = 120_000;
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
const bytesOf = (value: string) => new TextEncoder().encode(value);
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
let workspaceId: string;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-restore-older-acra-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("restoring an older backup that lists the ACRA models", () => {
  it("previews without them, restores everything else, and leaves the current ACRA rows as they are", async () => {
    const base = await createTestWorkspace(db, "older-acra");
    workspaceId = base.workspaceId;
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, FULL as unknown as [string, "READ"][]);
    await makeMembership(user.id, workspaceId, role.id);
    const ctx = personCtx(user.id, workspaceId, role.id);
    const company = await db.company.create({ data: { workspaceId, uen: "201912345K", name: "ZZ UX TEST OLDER ACRA PTE. LTD." } });
    await db.acraEntity.create({ data: { workspaceId, uen: "ZZ0000001A", entityName: "ZZ UX TEST CURRENT", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-08T00:00:00Z" } });

    const backup = await createWorkspaceBackup(ctx, {});
    const stored = await db.workspaceBackup.findUniqueOrThrow({ where: { id: backup.id } });
    const file = await db.storedFile.findUniqueOrThrow({ where: { id: stored.storedFileId! } });
    const tar = gunzipBytes(await getStorageProvider().get(file.storageKey));
    const acraRows = ["ZZ0000001A", "ZZ0000009Z"].map((uen) => JSON.stringify({ workspaceId, uen, entityName: "ZZ UX TEST FROM THE OLD BACKUP", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01T00:00:00Z" }));
    const entries = readTarEntries(tar).flatMap((entry) => {
      if (entry.name !== MANIFEST_ENTRY) return [entry];
      const manifest = JSON.parse(text(entry.bytes));
      manifest.models.AcraEntity = acraRows.length;
      manifest.models.AcraSyncState = 1;
      const state = JSON.stringify({ workspaceId, id: "main", entityCount: 99, collectionLastUpdatedAt: "2026-12-01T00:00:00Z" });
      return [
        { ...entry, bytes: bytesOf(JSON.stringify(manifest)) },
        { ...entry, name: "data/AcraEntity.ndjson", bytes: bytesOf(acraRows.join("\n") + "\n") },
        { ...entry, name: "data/AcraSyncState.ndjson", bytes: bytesOf(state + "\n") },
      ];
    });
    const rewritten = await storeFile(ctx, { name: "older-acra.tar.gz", mimeType: BACKUP_MIME_TYPE, bytes: gzipBytes(buildTarArchive(entries)) });
    const older = await getScopedDb(ctx).workspaceBackup.create({
      data: { workspaceId, name: "Older with ACRA", backupType: "MANUAL", status: "COMPLETED", storedFileId: rewritten.id, createdById: user.id, completedAt: new Date() },
      select: { id: true },
    });
    await db.company.update({ where: { id: company.id }, data: { name: "ZZ UX TEST CHANGED PTE. LTD." } });

    const preview = await previewWorkspaceRestore(ctx, { backupId: older.id });
    expect(preview.models.map((m) => m.model)).not.toContain("AcraEntity");
    expect(preview.models.map((m) => m.model)).not.toContain("AcraSyncState");
    expect(preview.cleared.map((m) => m.model)).not.toContain("AcraEntity");

    await restoreWorkspaceBackup(ctx, { backupId: older.id, confirm: "RESTORE" });

    expect((await db.company.findUniqueOrThrow({ where: { id: company.id } })).name).toBe("ZZ UX TEST OLDER ACRA PTE. LTD.");
    const rows = await db.acraEntity.findMany({ where: { workspaceId } });
    expect(rows.map((row) => [row.uen, row.entityName])).toEqual([["ZZ0000001A", "ZZ UX TEST CURRENT"]]);
    expect(await db.acraSyncState.count({ where: { workspaceId } })).toBe(0);
  }, TIMEOUT);
});
