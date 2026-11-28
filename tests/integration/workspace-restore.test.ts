import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { gzipBytes } from "@/lib/backup/gzip-bytes";
import { LOCKED_BACKUP_MIME_TYPE } from "@/lib/backup/lock/lock-constants";
import { BACKUP_MIME_TYPE } from "@/lib/backup/backup-format";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { storeFile } from "@/lib/storage/store-file";
import { buildWorkspaceArchive } from "@/server/backups/build-workspace-archive";
import { collectBackupPayload } from "@/server/backups/collect-backup-payload";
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
const FULL = [
  ["backup", "READ"],
  ["backup", "CREATE"],
  ["backup", "UPDATE"],
  ["backup", "DELETE"],
] as const;
const bytesOf = (text: string) => new TextEncoder().encode(text);

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
const created: string[] = [];

interface Fixture {
  workspaceId: string;
  ctx: Ctx;
  userId: string;
  roleId: string;
  companyId: string;
  fileId: string;
  requestId: string;
}

// A workspace with an Admin and rows that cover the awkward column types: BigInt, Decimal, a date-only column, a null Json,
// a row that points at its parent, the rule/version circle, a stored file and a link copy that backups redact.
async function seed(label: string): Promise<Fixture> {
  const base = await createTestWorkspace(db, label);
  created.push(base.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(base.workspaceId, FULL as unknown as [string, "READ"][]);
  await makeMembership(user.id, base.workspaceId, role.id);
  const ctx = personCtx(user.id, base.workspaceId, role.id);
  const workspaceId = base.workspaceId;
  const company = await db.company.create({
    data: { workspaceId, uen: "201912345K", name: "Kopi Lane Holdings", incorporationDate: new Date("2020-03-05T00:00:00Z"), paidUpCapitalCents: BigInt("123456789012") },
  });
  const parent = await db.chartOfAccount.create({ data: { workspaceId, code: "1000", name: "Assets", accountType: "ASSET", isHeader: true, createdById: user.id } });
  await db.chartOfAccount.create({ data: { workspaceId, code: "1100", name: "Cash", accountType: "ASSET", parentId: parent.id } });
  await db.exchangeRate.create({
    data: { workspaceId, sourceCurrency: "USD", rate: "1.35125000", rateDate: new Date("2026-11-20T00:00:00Z"), rateType: "MANUAL_RATE" },
  });
  const rule = await db.deadlineRule.create({ data: { workspaceId, code: "AR", name: "Annual return" } });
  const version = await db.deadlineRuleVersion.create({
    data: { workspaceId, ruleId: rule.id, version: 1, state: "PUBLISHED", schemaVersion: 1, configHash: "abc" },
  });
  await db.deadlineRule.update({ where: { id: rule.id }, data: { currentVersionId: version.id } });
  await db.connector.create({ data: { workspaceId, type: "AI", name: "Kopi Lane AI", provider: "openrouter", configEncrypted: "v1:not-a-real-secret" } });
  const request = await db.clientRequest.create({
    data: { workspaceId, companyId: company.id, title: "Send accounts", publicTokenHash: "hash-" + workspaceId, publicTokenEncrypted: "enc-original", createdById: user.id },
  });
  const file = await storeFile(ctx, { name: "ledger.pdf", mimeType: "application/pdf", bytes: bytesOf("Harbourline ledger v1") });
  return { workspaceId, ctx, userId: user.id, roleId: role.id, companyId: company.id, fileId: file.id, requestId: request.id };
}

// Every exported model's rows as sorted lines, leaving out the audit log (a restore adds its own entry, by design).
async function snapshot(ctx: Ctx): Promise<Record<string, string[]>> {
  const payload = await collectBackupPayload(ctx);
  const out: Record<string, string[]> = {};
  for (const entry of payload.dataEntries) {
    const model = entry.name.replace(/^data\//, "").replace(/\.ndjson$/, "");
    if (model === "AuditLog") continue;
    out[model] = new TextDecoder().decode(entry.bytes).split("\n").filter(Boolean).sort();
  }
  return out;
}

async function storeFakeBackup(ctx: Ctx, bytes: Uint8Array, mimeType: string, name: string): Promise<string> {
  const stored = await storeFile(ctx, { name: name + ".tar.gz", mimeType, bytes });
  const row = await getScopedDb(ctx).workspaceBackup.create({
    data: { workspaceId: ctx.workspaceId, name, backupType: "MANUAL", status: "COMPLETED", storedFileId: stored.id, createdById: ctx.userId, completedAt: new Date() },
    select: { id: true },
  });
  return row.id;
}

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-restore-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

// Password attempts are limited per person and per backup.
beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "backup-password:" } } });
});

describe("restoring a workspace backup", () => {
  it("puts back the rows and files of the backup, keeps the Admin, and takes a safety backup first", async () => {
    const fx = await seed("restore-main");
    const other = await seed("restore-other");
    const otherBefore = await snapshot(other.ctx);
    const adminBefore = await db.user.findUnique({ where: { id: fx.userId }, select: { passwordHash: true } });
    const backup = await createWorkspaceBackup(fx.ctx, { name: "Kopi Lane before filing" });
    expect(backup.status).toBe("COMPLETED");
    const before = await snapshot(fx.ctx);
    const { workspaceId } = fx;

    // Change the data: edit, delete, add, remove a file, add a file, change a link copy (same hash) and add a new request.
    await db.company.update({ where: { id: fx.companyId }, data: { name: "Changed Name Pte Ltd", paidUpCapitalCents: BigInt(5) } });
    await db.chartOfAccount.deleteMany({ where: { workspaceId, code: "1100" } });
    await db.company.create({ data: { workspaceId, uen: "202012345L", name: "Harbourline Logistics" } });
    await db.exchangeRate.deleteMany({ where: { workspaceId } });
    await db.clientRequest.update({ where: { id: fx.requestId }, data: { publicTokenEncrypted: "enc-current" } });
    const oldFile = await db.storedFile.findUniqueOrThrow({ where: { id: fx.fileId } });
    await db.storedFile.deleteMany({ where: { id: fx.fileId } });
    await getStorageProvider().remove(oldFile.storageKey);
    const extra = await storeFile(fx.ctx, { name: "new.pdf", mimeType: "application/pdf", bytes: bytesOf("added after the backup") });
    const extraKey = (await db.storedFile.findUniqueOrThrow({ where: { id: extra.id } })).storageKey;
    expect(await snapshot(fx.ctx)).not.toEqual(before);

    const report = await restoreWorkspaceBackup(fx.ctx, { backupId: backup.id, confirm: "RESTORE" });

    // The data matches the backup, column for column.
    expect(await snapshot(fx.ctx)).toEqual(before);
    expect(report.rowsRestored).toBeGreaterThan(5);
    expect(report.filesRestored).toBe(1);
    // The file is back on disk with its bytes, and the file added later is gone.
    const back = await readStoredFile(fx.ctx, fx.fileId);
    expect(new TextDecoder().decode(back.bytes)).toBe("Harbourline ledger v1");
    expect(await getStorageProvider().exists(oldFile.storageKey)).toBe(true);
    expect(await getStorageProvider().exists(extraKey)).toBe(false);
    // The link copy that backups never hold stays as it is now, because the link (its hash) is the same.
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: fx.requestId } })).publicTokenEncrypted).toBe("enc-current");
    expect(report.secretsKept).toBeGreaterThan(0);
    // The safety backup holds the state from just before the restore.
    const safety = await db.workspaceBackup.findFirstOrThrow({ where: { workspaceId, name: { startsWith: "Before restore of" } } });
    expect(safety.status).toBe("COMPLETED");
    expect(safety.name).toBe("Before restore of Kopi Lane before filing");
    expect((safety.manifestJson as { models: Record<string, number> }).models.Company).toBe(2);
    expect(report.safetyBackupId).toBe(safety.id);
    // The Admin keeps access and is still an Admin-role member; nobody's password changed.
    const membership = await db.membership.findUniqueOrThrow({ where: { userId_workspaceId: { userId: fx.userId, workspaceId } } });
    expect(membership).toMatchObject({ status: "ACTIVE", roleId: fx.roleId });
    expect((await db.user.findUnique({ where: { id: fx.userId }, select: { passwordHash: true } }))?.passwordHash).toBe(adminBefore?.passwordHash);
    // An audit entry records it, and the older history is still there.
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "BACKUP_RESTORED" } });
    expect(audit.resourceId).toBe(backup.id);
    expect(await db.auditLog.count({ where: { workspaceId, action: "BACKUP_CREATED" } })).toBeGreaterThanOrEqual(2);
    // Another workspace is untouched.
    expect(await snapshot(other.ctx)).toEqual(otherBefore);
    expect(await getStorageProvider().exists((await db.storedFile.findUniqueOrThrow({ where: { id: other.fileId } })).storageKey)).toBe(true);
  }, TIMEOUT);

  it("keeps the live link when the link was replaced after the backup", async () => {
    const fx = await seed("restore-secret");
    const backup = await createWorkspaceBackup(fx.ctx, {});
    await db.clientRequest.update({ where: { id: fx.requestId }, data: { publicTokenHash: "hash-rotated", publicTokenEncrypted: "enc-rotated" } });
    const report = await restoreWorkspaceBackup(fx.ctx, { backupId: backup.id, confirm: "RESTORE" });
    const row = await db.clientRequest.findUniqueOrThrow({ where: { id: fx.requestId } });
    // The old link (the backup's hash) was replaced, so it must not come back; the live link and its copy stay.
    expect(row.publicTokenHash).toBe("hash-rotated");
    expect(row.publicTokenEncrypted).toBe("enc-rotated");
    expect(report.notices.join(" ")).toContain("kept the state they have now");
  }, TIMEOUT);

  it("refuses a backup from a different schema migration and changes nothing", async () => {
    const fx = await seed("restore-schema");
    const built = await buildWorkspaceArchive(fx.ctx, { createdAt: new Date(), schemaMigration: "20200101000000_old_schema" });
    const id = await storeFakeBackup(fx.ctx, gzipBytes(built.archive), BACKUP_MIME_TYPE, "Old schema backup");
    await db.company.update({ where: { id: fx.companyId }, data: { name: "Changed Name Pte Ltd" } });
    const before = await snapshot(fx.ctx);
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/unrecognised version/);
    expect(await snapshot(fx.ctx)).toEqual(before);
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
    // The same archive with the current migration is accepted, so it was the migration that was refused.
    const current = await readSchemaMigration(fx.ctx);
    const ok = await buildWorkspaceArchive(fx.ctx, { createdAt: new Date(), schemaMigration: current });
    const okId = await storeFakeBackup(fx.ctx, gzipBytes(ok.archive), BACKUP_MIME_TYPE, "Current schema backup");
    await restoreWorkspaceBackup(fx.ctx, { backupId: okId, confirm: "RESTORE" });
    expect((await db.company.findUniqueOrThrow({ where: { id: fx.companyId } })).name).toBe("Changed Name Pte Ltd");
  }, TIMEOUT);

  it("refuses a backup made from another workspace", async () => {
    const fx = await seed("restore-foreign-a");
    const other = await seed("restore-foreign-b");
    const current = await readSchemaMigration(fx.ctx);
    const built = await buildWorkspaceArchive(other.ctx, { createdAt: new Date(), schemaMigration: current });
    const id = await storeFakeBackup(fx.ctx, gzipBytes(built.archive), BACKUP_MIME_TYPE, "Someone else's backup");
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/another workspace/);
  }, TIMEOUT);

  it("needs the password for a locked backup", async () => {
    const fx = await seed("restore-locked");
    const id = await storeFakeBackup(fx.ctx, new Uint8Array(200).fill(7), LOCKED_BACKUP_MIME_TYPE, "Locked backup");
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/password/);
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, password: "wrong password", confirm: "RESTORE" })).rejects.toBeInstanceOf(Error);
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
  }, TIMEOUT);

  it("refuses while an import or another restore holds the install lock, and needs the typed word and backup:update", async () => {
    const fx = await seed("restore-busy");
    const backup = await createWorkspaceBackup(fx.ctx, {});
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: backup.id, confirm: "restore" })).rejects.toBeInstanceOf(ValidationError);
    const lock = await acquireInstallImportLock();
    expect(lock).not.toBeNull();
    try {
      await expect(restoreWorkspaceBackup(fx.ctx, { backupId: backup.id, confirm: "RESTORE" })).rejects.toBeInstanceOf(ConflictError);
    } finally {
      await lock!.release();
    }
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
    const reader = await makeRole(fx.workspaceId, [["backup", "READ"]]);
    await expect(restoreWorkspaceBackup({ ...fx.ctx, roleId: reader.id }, { backupId: backup.id, confirm: "RESTORE" })).rejects.toBeInstanceOf(PermissionError);
    await expect(restoreWorkspaceBackup({ ...fx.ctx, actor: "agent" }, { backupId: backup.id, confirm: "RESTORE" })).rejects.toBeInstanceOf(PermissionError);
  }, TIMEOUT);
});
