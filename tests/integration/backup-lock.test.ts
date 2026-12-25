import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { gzipBytes } from "../helpers/old-backup/gzip-bytes";
import { buildTarArchive } from "../helpers/old-backup/build-tar-archive";
import type { TarStreamEntry } from "@/lib/backup/tar/tar-types";
import { isLockedBackup } from "@/lib/backup/lock/is-locked-backup";
import { bytesFrom } from "../helpers/old-backup/bytes-from";
import { openLockedBytes } from "../helpers/old-backup/open-locked-bytes";
import { sealBackupBytes } from "../helpers/old-backup/seal-backup-bytes";
import { withFileHandle } from "../helpers/old-backup/with-file-handle";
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
import { setBackupLock } from "@/server/backups/lock/set-backup-lock";
import { randomBytes } from "node:crypto";
import { commitBackupLock } from "@/lib/backup/lock/commit-backup-lock";
import { createLockMaterial } from "@/lib/backup/lock/create-lock-material";
import { LOCKED_BACKUP_MIME_TYPE, SCRYPT_DEFAULT } from "@/lib/backup/lock/lock-constants";
import { readBackupLock } from "@/lib/backup/lock/read-backup-lock";
import { sealLockedBackup } from "../helpers/old-backup/seal-locked-backup";
import { wrapKeyEncryptionKey } from "@/lib/backup/lock/wrap-key-encryption-key";
import { openFileKey, PASSWORD_REFUSED } from "@/server/backups/lock/open-file-key";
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
const GZ = gzipBytes(buildTarArchive([{ name: "note.txt", bytes: new TextEncoder().encode("Mei Ling Tan") }]));

async function namesAndText(entries: AsyncIterable<TarStreamEntry>): Promise<{ name: string; text: string }[]> {
  const out: { name: string; text: string }[] = [];
  for await (const entry of entries) out.push({ name: entry.name, text: Buffer.from(await bytesFrom(entry.body)).toString() });
  return out;
}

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

// A download whose bytes nobody reads: its file is closed again.
async function downloaded(input: { backupId: string; password: string }) {
  const result = await confirmLockedDownload(ctx, input);
  if (result.locked) result.file.stream.destroy();
  return result;
}

let releaseMutex: () => Promise<void>;

// The password attempts are limited per person and per backup, so each test starts with a clean count.
// Lock changes are audited in every workspace of the install (a big test database has thousands), so the rows written
// into other workspaces are removed again.
async function clearOtherWorkspaceAudits(): Promise<void> {
  await db.auditLog.deleteMany({ where: { action: { startsWith: "BACKUP_LOCK_" }, summary: { contains: "changed from another workspace" } } });
}

async function clearPasswordAttempts(): Promise<void> {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "backup-password:" } } });
}

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-lock-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  ws = await createTestWorkspace(db, "backup-lock");
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, FULL as unknown as [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][]);
  ctx = personCtx(user.id, ws.workspaceId, role.id);
}, 120_000);

beforeEach(clearPasswordAttempts);
afterEach(clearOtherWorkspaceAudits);

afterAll(async () => {
  await clearPasswordAttempts();
  await db.backupSettings.updateMany({
    where: { id: "default" },
    data: { passwordVerifier: null, lockSalt: null, wrappedKeyCiphertext: null, scryptLogN: null, scryptR: null, scryptP: null },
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
    expect(Buffer.from(await openLockedBytes(sealedBackup.bytes, PASSWORD))).toEqual(Buffer.from(GZ));
    await expect(openLockedBytes(sealedBackup.bytes, WRONG)).rejects.toThrow();
  }, TIMEOUT);

  it("download: a locked backup needs its password typed again", async () => {
    const backupId = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(confirmLockedDownload(ctx, { backupId, password: WRONG })).rejects.toThrow(ValidationError);
    expect(await downloaded({ backupId, password: PASSWORD })).toMatchObject({ locked: true });
    const audit = await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "BACKUP_LOCKED_DOWNLOAD" } });
    expect(audit).toBe(1);
  }, TIMEOUT);

  it("restore preview: a locked file is opened only after the password is given", async () => {
    const backupId = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    await expect(openBackupForRestore(ctx, { backupId })).rejects.toThrow(ValidationError);
    await expect(openBackupForRestore(ctx, { backupId, password: WRONG })).rejects.toThrow(ValidationError);
    const opened = await openBackupForRestore(ctx, { backupId, password: PASSWORD });
    expect(opened.locked).toBe(true);
    const [entry] = await namesAndText(opened.entries());
    expect(entry).toEqual({ name: "note.txt", text: "Mei Ling Tan" });
    await opened.close();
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
    expect(await downloaded({ backupId: row.id, password: PASSWORD })).toMatchObject({ locked: true });
    const confirmed = await confirmLockedDownload(ctx, { backupId: row.id, password: PASSWORD });
    expect(confirmed.locked && isLockedBackup(await bytesFrom(confirmed.file.stream))).toBe(true);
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
    expect(await downloaded({ backupId: oldFile, password: PASSWORD })).toMatchObject({ locked: true });
    await expect(confirmLockedDownload(ctx, { backupId: oldFile, password: NEW_PASSWORD })).rejects.toThrow(ValidationError);
    const fresh = await sealBackupBytes(GZ);
    expect(Buffer.from(await openLockedBytes(fresh.bytes, NEW_PASSWORD))).toEqual(Buffer.from(GZ));
    await expect(openLockedBytes(fresh.bytes, PASSWORD)).rejects.toThrow();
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
    expect(await downloaded({ backupId: oldFile, password: NEW_PASSWORD })).toMatchObject({ locked: true });
  }, TIMEOUT);
});

describe("backup password lock: limits, key settings and concurrent changes", () => {
  it("refuses the sixth password attempt within a minute (per person and per backup), without reading the file", async () => {
    await setBackupLock(ctx, { password: PASSWORD, confirmPassword: PASSWORD });
    const backupId = await storeLockedBackup((await sealBackupBytes(GZ)).bytes);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(confirmLockedDownload(ctx, { backupId, password: WRONG })).rejects.toThrow(ValidationError);
    }
    const sixth = confirmLockedDownload(ctx, { backupId, password: PASSWORD });
    await expect(sixth).rejects.toMatchObject({ code: "RATE_LIMITED", httpStatus: 429 });
    await expect(openBackupForRestore(ctx, { backupId, password: PASSWORD })).rejects.toMatchObject({ httpStatus: 429 });
    await expect(removeBackupLock(ctx, { currentPassword: PASSWORD })).rejects.toMatchObject({ httpStatus: 429 });
  }, TIMEOUT);

  it("a file made under the current lock is checked by the verifier alone, and a miss is final", async () => {
    const record = await readBackupLock();
    // Sealed with an unrelated key but the current lock's salt: only the verifier can say yes, no decryption happens.
    const bytes = sealLockedBackup(GZ, randomBytes(32), record!.lockSalt, SCRYPT_DEFAULT);
    expect(await withFileHandle(bytes, (handle) => openFileKey(handle, PASSWORD))).toHaveLength(32);
    await expect(withFileHandle(bytes, (handle) => openFileKey(handle, WRONG))).rejects.toThrow(PASSWORD_REFUSED);
  }, TIMEOUT);

  it("stores the scrypt settings with the lock and seals with them; refuses to seal without them", async () => {
    const row = await db.backupSettings.findUniqueOrThrow({ where: { id: "default" } });
    expect([row.scryptLogN, row.scryptR, row.scryptP]).toEqual([SCRYPT_DEFAULT.logN, SCRYPT_DEFAULT.r, SCRYPT_DEFAULT.p]);
    await db.backupSettings.update({ where: { id: "default" }, data: { scryptLogN: null } });
    await expect(sealBackupBytes(GZ)).rejects.toThrow(/key settings/);
    await db.backupSettings.update({ where: { id: "default" }, data: { scryptLogN: SCRYPT_DEFAULT.logN } });
    expect((await sealBackupBytes(GZ)).locked).toBe(true);
  }, TIMEOUT);

  it("a change that lost the race is refused, and every workspace gets the audit entry", async () => {
    const other = await createTestWorkspace(db, "backup-lock-other");
    const material = await createLockMaterial("Somebody else 2027 passwords");
    const values = {
      passwordVerifier: material.verifier,
      lockSalt: material.lockSalt.toString("base64"),
      wrappedKeyCiphertext: wrapKeyEncryptionKey(material.kek),
      scryptLogN: material.kdf.logN,
      scryptR: material.kdf.r,
      scryptP: material.kdf.p,
      passwordUpdatedAt: new Date(),
    };
    const audit = { action: "BACKUP_LOCK_CHANGED", resource: "backup", resourceId: "backup-lock", summary: "Backup password changed." };
    await expect(commitBackupLock(ctx, values, audit, "not the stored verifier")).rejects.toThrow(ConflictError);
    const current = (await readBackupLock())!.verifier;
    await commitBackupLock(ctx, values, audit, current);
    for (const workspaceId of [ws.workspaceId, other.workspaceId]) {
      expect(await db.auditLog.count({ where: { workspaceId, action: "BACKUP_LOCK_CHANGED", summary: { startsWith: "Backup password changed." } } })).toBeGreaterThan(0);
    }
    await deleteTestWorkspace(db, other.workspaceId);
    await removeBackupLock(ctx, { currentPassword: "Somebody else 2027 passwords" });
  }, TIMEOUT);

  it("two people setting the first password at once: one wins, the other is refused", async () => {
    const results = await Promise.allSettled([
      setBackupLock(ctx, { password: PASSWORD, confirmPassword: PASSWORD }),
      setBackupLock(ctx, { password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason).toBeInstanceOf(ConflictError);
  }, TIMEOUT);
});
