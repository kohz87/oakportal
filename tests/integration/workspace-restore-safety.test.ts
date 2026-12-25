import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { MANIFEST_ENTRY, BACKUP_MIME_TYPE } from "@/lib/backup/backup-format";
import { gunzipBytes } from "../helpers/old-backup/gunzip-bytes";
import { gzipBytes } from "../helpers/old-backup/gzip-bytes";
import { clearRestoreMarker } from "@/lib/backup/restore/clear-restore-marker";
import { setRestoreMarker } from "@/lib/backup/restore/set-restore-marker";
import { buildTarArchive } from "../helpers/old-backup/build-tar-archive";
import { readTarEntries } from "../helpers/old-backup/read-tar-entries";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { readSchemaMigration } from "@/server/backups/read-schema-migration";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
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

const TIMEOUT = 120_000;
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
const bytesOf = (text: string) => new TextEncoder().encode(text);
const restore = (ctx: Ctx, backupId: string) => restoreWorkspaceBackup(ctx, { backupId, confirm: "RESTORE" });

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
const created: string[] = [];

interface Fixture {
  workspaceId: string;
  ctx: Ctx;
  userId: string;
  companyId: string;
}

async function seed(label: string): Promise<Fixture> {
  const base = await createTestWorkspace(db, label);
  created.push(base.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(base.workspaceId, FULL as unknown as [string, "READ"][]);
  await makeMembership(user.id, base.workspaceId, role.id);
  const company = await db.company.create({ data: { workspaceId: base.workspaceId, uen: "201912345K", name: "Kopi Lane Holdings" } });
  return { workspaceId: base.workspaceId, ctx: personCtx(user.id, base.workspaceId, role.id), userId: user.id, companyId: company.id };
}

const newRequest = (fx: Fixture, tag: string) =>
  db.clientRequest.create({
    data: { workspaceId: fx.workspaceId, companyId: fx.companyId, title: "Send accounts " + tag, publicTokenHash: "hash-" + tag + fx.workspaceId, publicTokenEncrypted: "enc-" + tag, createdById: fx.userId },
  });

const newToken = (fx: Fixture, tag: string) =>
  db.agentToken.create({ data: { workspaceId: fx.workspaceId, name: "Harbourline agent " + tag, tokenHash: "tok-" + tag + fx.workspaceId, tokenPrefix: "oak_" + tag, scopes: ["read"], createdById: fx.userId } });

async function storeBackupFrom(ctx: Ctx, bytes: Uint8Array, name: string): Promise<string> {
  const stored = await storeFile(ctx, { name: name + ".tar.gz", mimeType: BACKUP_MIME_TYPE, bytes });
  const row = await getScopedDb(ctx).workspaceBackup.create({
    data: { workspaceId: ctx.workspaceId, name, backupType: "MANUAL", status: "COMPLETED", storedFileId: stored.id, createdById: ctx.userId, completedAt: new Date() },
    select: { id: true },
  });
  return row.id;
}

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-restore-safety-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "backup-password:" } } });
});

describe("a restore never brings back revoked or dead credentials", () => {
  it("keeps a revoked agent token revoked, adds back a deleted one revoked, and keeps a newer one", async () => {
    const fx = await seed("safe-token");
    const leaked = await newToken(fx, "a");
    const deleted = await newToken(fx, "b");
    await db.mcpToolSetting.create({ data: { workspaceId: fx.workspaceId, toolName: "search_companies", enabled: true } });
    const backup = await createWorkspaceBackup(fx.ctx, {});
    const revokedAt = new Date(Date.now() - 1000);
    await db.agentToken.update({ where: { id: leaked.id }, data: { revokedAt } });
    await db.agentToken.delete({ where: { id: deleted.id } });
    const newer = await newToken(fx, "c");
    await db.mcpToolSetting.deleteMany({ where: { workspaceId: fx.workspaceId } });
    const report = await restore(fx.ctx, backup.id);
    expect((await db.agentToken.findUniqueOrThrow({ where: { id: leaked.id } })).revokedAt?.getTime()).toBe(revokedAt.getTime());
    expect((await db.agentToken.findUniqueOrThrow({ where: { id: deleted.id } })).revokedAt).not.toBeNull();
    expect((await db.agentToken.findUniqueOrThrow({ where: { id: newer.id } })).revokedAt).toBeNull();
    expect((await db.mcpToolSetting.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } })).enabled).toBe(false);
    expect(report.notices.join(" ")).toContain("added back revoked");
  }, TIMEOUT);

  it("keeps a cancelled request link cancelled, restores a vanished link expired and keeps a rotated connector key", async () => {
    const fx = await seed("safe-link");
    const cancelled = await newRequest(fx, "x");
    const vanished = await newRequest(fx, "y");
    const connector = await db.connector.create({
      data: { workspaceId: fx.workspaceId, type: "AI", name: "Kopi Lane AI", provider: "openrouter", configEncrypted: "v1:old-key" },
    });
    const backup = await createWorkspaceBackup(fx.ctx, {});
    await db.clientRequest.update({ where: { id: cancelled.id }, data: { status: "REQUEST_CANCELLED", cancelledAt: new Date() } });
    await db.clientRequest.delete({ where: { id: vanished.id } });
    await db.connector.update({ where: { id: connector.id }, data: { configEncrypted: "v1:rotated-key" } });
    const report = await restore(fx.ctx, backup.id);
    const now = await db.clientRequest.findUniqueOrThrow({ where: { id: cancelled.id } });
    expect(now.status).toBe("REQUEST_CANCELLED");
    expect(now.cancelledAt).not.toBeNull();
    const back = await db.clientRequest.findUniqueOrThrow({ where: { id: vanished.id } });
    expect(back.expiresAt).not.toBeNull();
    expect(back.expiresAt!.getTime()).toBeLessThanOrEqual(Date.now());
    expect((await db.connector.findUniqueOrThrow({ where: { id: connector.id } })).configEncrypted).toBe("v1:rotated-key");
    expect(report.notices.join(" ")).toContain("came back expired");
  }, TIMEOUT);
});

describe("the workspace is read-only while a restore runs", () => {
  it("refuses scoped writes while the marker is set, still reads, and ignores a stale marker", async () => {
    const fx = await seed("safe-marker");
    const scoped = getScopedDb(fx.ctx);
    await setRestoreMarker(fx.workspaceId);
    try {
      await expect(scoped.company.update({ where: { id: fx.companyId }, data: { name: "Changed" } })).rejects.toThrow("A restore is running in this workspace; try again in a few minutes");
      await expect(scoped.company.create({ data: { workspaceId: fx.workspaceId, uen: "202012345L", name: "Harbourline Logistics" } })).rejects.toBeInstanceOf(ConflictError);
      expect(await scoped.company.count()).toBe(1);
    } finally {
      await clearRestoreMarker(fx.workspaceId);
    }
    await scoped.company.update({ where: { id: fx.companyId }, data: { name: "Changed" } });
    // A marker left by a crashed restore (older than any restore can last) does not block writes, and the next lock holder clears it.
    await db.workspace.update({ where: { id: fx.workspaceId }, data: { restoringSince: new Date(Date.now() - 3 * 60 * 60 * 1000) } });
    await scoped.company.update({ where: { id: fx.companyId }, data: { name: "Changed again" } });
    const lock = await acquireInstallImportLock();
    await lock!.release();
    expect((await db.workspace.findUniqueOrThrow({ where: { id: fx.workspaceId } })).restoringSince).toBeNull();
  }, TIMEOUT);

  it("clears the marker after a successful restore and after a failed one", async () => {
    const fx = await seed("safe-clear");
    const backup = await createWorkspaceBackup(fx.ctx, {});
    await restore(fx.ctx, backup.id);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: fx.workspaceId } })).restoringSince).toBeNull();
    // A backup whose manifest counts do not match its data passes the first checks and fails once the archive is opened in full.
    const current = await readSchemaMigration(fx.ctx);
    const plain = await createWorkspaceBackup(fx.ctx, {});
    const stored = await db.workspaceBackup.findUniqueOrThrow({ where: { id: plain.id } });
    const file = await db.storedFile.findUniqueOrThrow({ where: { id: stored.storedFileId! } });
    const tar = gunzipBytes(await getStorageProvider().get(file.storageKey));
    const entries = readTarEntries(tar).map((entry) => {
      if (entry.name !== MANIFEST_ENTRY) return entry;
      const manifest = JSON.parse(new TextDecoder().decode(entry.bytes));
      manifest.models.Company = 99;
      manifest.schemaMigration = current;
      return { ...entry, bytes: bytesOf(JSON.stringify(manifest)) };
    });
    const badId = await storeBackupFrom(fx.ctx, gzipBytes(buildTarArchive(entries)), "Damaged counts");
    await expect(restore(fx.ctx, badId)).rejects.toThrow(/damaged/);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: fx.workspaceId } })).restoringSince).toBeNull();
    await getScopedDb(fx.ctx).company.update({ where: { id: fx.companyId }, data: { name: "Writable again" } });
  }, TIMEOUT);
});

describe("restore memory limits", () => {
  it("refuses a backup above RESTORE_MAX_BYTES before taking a safety backup", async () => {
    const fx = await seed("safe-cap");
    const backup = await createWorkspaceBackup(fx.ctx, {});
    process.env.RESTORE_MAX_BYTES = "1000";
    try {
      await expect(restore(fx.ctx, backup.id)).rejects.toThrow(/larger than the restore limit/);
    } finally {
      delete process.env.RESTORE_MAX_BYTES;
    }
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
    expect((await db.workspace.findUniqueOrThrow({ where: { id: fx.workspaceId } })).restoringSince).toBeNull();
  }, TIMEOUT);
});

describe("a stored file that is missing on disk", () => {
  it("is listed in the backup, which still completes, and a restore of it works", async () => {
    const fx = await seed("safe-missing");
    const good = await storeFile(fx.ctx, { name: "ledger.pdf", mimeType: "application/pdf", bytes: bytesOf("Harbourline ledger") });
    const lost = await storeFile(fx.ctx, { name: "signature.png", mimeType: "image/png", bytes: bytesOf("signature") });
    const lostRow = await db.storedFile.findUniqueOrThrow({ where: { id: lost.id } });
    await getStorageProvider().remove(lostRow.storageKey);
    const backup = await createWorkspaceBackup(fx.ctx, {});
    expect(backup.status).toBe("COMPLETED");
    expect(backup.errorMessage).toBe("1 stored file was missing on disk and is not in this backup: signature.png.");
    expect((backup.manifestJson as { missingFiles: unknown[] }).missingFiles).toEqual([{ storedFileId: lost.id, key: lostRow.storageKey, name: "signature.png", reason: "missing" }]);
    expect((backup.manifestJson as { files: unknown[] }).files).toHaveLength(1);
    const report = await restore(fx.ctx, backup.id);
    expect(report.notices.join(" ")).toContain("already missing or damaged on disk");
    expect(await db.storedFile.count({ where: { id: { in: [good.id, lost.id] } } })).toBe(2);
    expect(await getStorageProvider().exists(lostRow.storageKey)).toBe(false);
    expect(await getStorageProvider().exists((await db.storedFile.findUniqueOrThrow({ where: { id: good.id } })).storageKey)).toBe(true);
  }, TIMEOUT);
});
