import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { gzipBytes } from "@/lib/backup/gzip-bytes";
import { isLockedBackup } from "@/lib/backup/lock/is-locked-backup";
import { openLockedBackupWithPassword } from "@/lib/backup/lock/open-locked-backup-with-password";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { storeFile } from "@/lib/storage/store-file";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { BACKUP_SYSTEM_GRANTS } from "@/server/backups/backup-system-grants";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { downloadWorkspaceBackup } from "@/server/backups/download-workspace-backup";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { assertBackupWriter } from "@/server/backups/assert-backup-writer";
import { openBackupForRestore } from "@/server/backups/lock/open-backup-for-restore";
import { changeBackupLock } from "@/server/backups/lock/change-backup-lock";
import { confirmLockedDownload } from "@/server/backups/lock/confirm-locked-download";
import { getBackupLockStatus } from "@/server/backups/lock/get-backup-lock-status";
import { removeBackupLock } from "@/server/backups/lock/remove-backup-lock";
import { sealBackupBytes } from "@/server/backups/lock/seal-backup-bytes";
import { setBackupLock } from "@/server/backups/lock/set-backup-lock";
import { LOCKED_BACKUP_MIME_TYPE } from "@/lib/backup/lock/lock-constants";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

// The backup password is one row for the whole install (BackupSettings), so these tests reset it when they finish.
const TIMEOUT = 60_000;
const FULL = [
  ["backup", "READ"],
  ["backup", "CREATE"],
  ["backup", "UPDATE"],
  ["backup", "DELETE"],
] as const;
const PASSWORD = "Kopi Lane 2026 backups";
const NEW_PASSWORD = "Harbourline 2027 backups";
const WRONG = "a password nobody set";
const GZ = gzipBytes(new TextEncoder().encode("tar bytes for Mei Ling Tan's records"));

let db: PrismaClient;
let storageDir: string;
let ws: TestWorkspace;
let ctx: Ctx;

async function storeLockedBackup(bytes: Uint8Array): Promise<string> {
  const stored = await storeFile(ctx, { name: "locked.oakbackup", mimeType: LOCKED_BACKUP_MIME_TYPE, bytes });
  const row = await getScopedDb(ctx).workspaceBackup.create({
    data: {
      workspaceId: ws.workspaceId,
      name: "Locked test backup",
      backupType: "MANUAL",
      status: "COMPLETED",
      storedFileId: stored.id,
      createdById: ctx.userId,
      completedAt: new Date(),
    },
    select: { id: true },
  });
  return row.id;
}

let releaseMutex: () => Promise<void>;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-lock-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  ws = await createTestWorkspace(db, "backup-lock");
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, FULL as unknown as [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][]);
  ctx = personCtx(user.id, ws.workspaceId, role.id);
});

afterAll(async () => {
  await db.backupSettings.updateMany({
    where: { id: "default" },
    data: { passwordVerifier: null, lockSalt: null, wrappedKeyCiphertext: null },
  });
  await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("backup password lock", () => {
  it("set: stores a verifier and a sealed key, never the password, and audits it", async () => {
    const status = await setBackupLock(ctx, { password: PASSWORD, confirmPassword: PASSWORD });
    expect(status.locked).toBe(true);
    const row = await db.backupSettings.findUnique({ where: { id: "default" } });
    expect(row?.passwordVerifier?.startsWith("$argon2id$")).toBe(true);
    expect(row?.wrappedKeyCiphertext?.startsWith("v1:")).toBe(true);
    expect(JSON.stringify(row)).not.toContain(PASSWORD);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: ws.workspaceId, action: "BACKUP_LOCK_SET" } });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit)).not.toContain(PASSWORD);
  }, TIMEOUT);

  it("set refuses a mismatch and a second set", async () => {
    await expect(setBackupLock(ctx, { password: PASSWORD, confirmPassword: "typed differently here" })).rejects.toThrow(ValidationError);
    await expect(setBackupLock(ctx, { password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })).rejects.toThrow(ConflictError);
  }, TIMEOUT);

  it("a read-only role and an agent cannot change the lock", async () => {
    const reader = await makeRole(ws.workspaceId, [["backup", "READ"]] as unknown as [string, "READ"][]);
    const readerCtx = personCtx(ctx.userId as string, ws.workspaceId, reader.id);
    await expect(removeBackupLock(readerCtx, { currentPassword: PASSWORD })).rejects.toThrow(PermissionError);
    expect(() => assertBackupWriter({ ...ctx, actor: "agent" })).toThrow(PermissionError);
  });

  it("scheduled sealing needs no password, and the file opens with the password alone", async () => {
    const sealedBackup = await sealBackupBytes(GZ);
    expect(sealedBackup.locked).toBe(true);
    expect(isLockedBackup(sealedBackup.bytes)).toBe(true);
    expect(Buffer.from(await openLockedBackupWithPassword(sealedBackup.bytes, PASSWORD))).toEqual(Buffer.from(GZ));
    await expect(openLockedBackupWithPassword(sealedBackup.bytes, WRONG)).rejects.toThrow();
  }, TIMEOUT);

  it("download: a locked backup needs its password typed again", async () => {
    const backupId = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(confirmLockedDownload(ctx, { backupId, password: WRONG })).rejects.toThrow(ValidationError);
    expect(await confirmLockedDownload(ctx, { backupId, password: PASSWORD })).toEqual({ locked: true });
    const audit = await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "BACKUP_LOCKED_DOWNLOAD" } });
    expect(audit).toBe(1);
  }, TIMEOUT);

  it("restore preview: a locked file is opened only after the password is given", async () => {
    const backupId = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(openBackupForRestore(ctx, { backupId })).rejects.toThrow(ValidationError);
    await expect(openBackupForRestore(ctx, { backupId, password: WRONG })).rejects.toThrow(ValidationError);
    const opened = await openBackupForRestore(ctx, { backupId, password: PASSWORD });
    expect(opened.locked).toBe(true);
    expect(Buffer.from(opened.bytes)).toEqual(Buffer.from(GZ));
  }, TIMEOUT);

  it("a scheduled backup is sealed, the GET download is refused, and the form path needs the password", async () => {
    const systemCtx = makeSystemCtx(ws.workspaceId, "Scheduled backup", BACKUP_SYSTEM_GRANTS);
    const row = await createWorkspaceBackup(systemCtx, { backupType: "SCHEDULED" });
    expect(row.status).toBe("COMPLETED");
    const stored = await db.storedFile.findUnique({ where: { id: row.storedFileId! } });
    expect(stored?.mimeType).toBe(LOCKED_BACKUP_MIME_TYPE);
    expect(stored?.name.endsWith(".oakbackup")).toBe(true);
    await expect(downloadWorkspaceBackup(ctx, { backupId: row.id })).rejects.toThrow(/locked/);
    await expect(confirmLockedDownload(ctx, { backupId: row.id, password: WRONG })).rejects.toThrow(ValidationError);
    expect(await confirmLockedDownload(ctx, { backupId: row.id, password: PASSWORD })).toEqual({ locked: true });
    const file = await downloadWorkspaceBackup(ctx, { backupId: row.id }, { passwordConfirmed: true });
    expect(isLockedBackup(file.bytes)).toBe(true);
    await expect(previewWorkspaceRestore(ctx, { backupId: row.id })).rejects.toThrow(ValidationError);
    const preview = await previewWorkspaceRestore(ctx, { backupId: row.id, password: PASSWORD });
    expect(preview.backupId).toBe(row.id);
  }, TIMEOUT);

  it("change: needs the current password; earlier files keep the old one", async () => {
    const oldFile = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(
      changeBackupLock(ctx, { currentPassword: WRONG, newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD }),
    ).rejects.toThrow(ValidationError);
    const status = await changeBackupLock(ctx, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
      confirmPassword: NEW_PASSWORD,
    });
    expect(status.locked).toBe(true);
    const audit = await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "BACKUP_LOCK_CHANGED" } });
    expect(audit).toBe(1);
    expect(await confirmLockedDownload(ctx, { backupId: oldFile, password: PASSWORD })).toEqual({ locked: true });
    await expect(confirmLockedDownload(ctx, { backupId: oldFile, password: NEW_PASSWORD })).rejects.toThrow(ValidationError);
    const fresh = await sealBackupBytes(GZ);
    expect(Buffer.from(await openLockedBackupWithPassword(fresh.bytes, NEW_PASSWORD))).toEqual(Buffer.from(GZ));
    await expect(openLockedBackupWithPassword(fresh.bytes, PASSWORD)).rejects.toThrow();
  }, TIMEOUT);

  it("remove: needs the current password; new backups are plain; earlier locked files still open", async () => {
    const oldFile = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(removeBackupLock(ctx, { currentPassword: WRONG })).rejects.toThrow(ValidationError);
    const status = await removeBackupLock(ctx, { currentPassword: NEW_PASSWORD });
    expect(status.locked).toBe(false);
    expect((await getBackupLockStatus(ctx)).locked).toBe(false);
    const plain = await sealBackupBytes(GZ);
    expect(plain.locked).toBe(false);
    expect(Buffer.from(plain.bytes)).toEqual(Buffer.from(GZ));
    const audit = await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "BACKUP_LOCK_REMOVED" } });
    expect(audit).toBe(1);
    expect(await confirmLockedDownload(ctx, { backupId: oldFile, password: NEW_PASSWORD })).toEqual({ locked: true });
  }, TIMEOUT);
});
