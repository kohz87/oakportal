import "./load-test-env";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { backupRows } from "@/app/(staff)/setup/backup/_lib/backup-rows";
import { INTERRUPTED_MESSAGE } from "@/lib/backup/fail-interrupted-backups";
import { clearRestoreMarker } from "@/lib/backup/restore/clear-restore-marker";
import { setRestoreMarker } from "@/lib/backup/restore/set-restore-marker";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { workspaceBackupsJob } from "@/lib/jobs/jobs/workspace-backups";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { storeFile } from "@/lib/storage/store-file";
import { BACKUP_SYSTEM_GRANTS } from "@/server/backups/backup-system-grants";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { pruneWorkspaceBackups } from "@/server/backups/prune-workspace-backups";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { runDueBackupSchedule } from "@/server/backups/run-due-backup-schedule";
import { saveBackupSchedule } from "@/server/backups/save-backup-schedule";
import { loadBackupNotices } from "@/server/home/load-backup-notices";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { loadTestDb } from "./helpers/test-db";

// The checksum of a stream, made to fail on demand (R6), or to do something first (R4).
const hash = vi.hoisted(() => ({ before: async () => undefined as void }));
vi.mock("@/lib/storage/hash-chunks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage/hash-chunks")>();
  return {
    hashChunks: async (...args: Parameters<typeof actual.hashChunks>) => {
      await hash.before();
      return actual.hashChunks(...args);
    },
  };
});
holdFixtureLock();

const TIMEOUT = 120_000;
let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
const created: string[] = [];

async function seed(label: string): Promise<{ workspaceId: string; ctx: Ctx }> {
  const { workspaceId } = await createTestWorkspace(db, label);
  created.push(workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, (["READ", "CREATE", "UPDATE", "DELETE"] as const).map((action) => ["backup", action]));
  await makeMembership(user.id, workspaceId, role.id);
  return { workspaceId, ctx: personCtx(user.id, workspaceId, role.id) };
}

async function keep(ctx: Ctx, name: string, text: string): Promise<string> {
  const { id } = await storeFile(ctx, { name, mimeType: "application/pdf", bytes: Buffer.from(text) });
  return join(storageDir, (await db.storedFile.findUniqueOrThrow({ where: { id } })).storageKey);
}

const filesOf = async (workspaceId: string) => (await readdir(join(storageDir, workspaceId), { recursive: true, withFileTypes: true }).catch(() => [])).filter((entry) => entry.isFile()).map((entry) => entry.name);
const statusOf = async (id: string) => (await db.workspaceBackup.findUniqueOrThrow({ where: { id } })).status;
const text = (path: string) => readFile(path, "utf8");

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-review-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterEach(() => {
  hash.before = async () => undefined;
  vi.restoreAllMocks();
  delete process.env.RESTORE_MAX_BYTES;
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("backups that had to leave a file out", () => {
  it("do not push out the last one that has it, and say so", async () => {
    const { workspaceId, ctx } = await seed("backup-whole");
    const path = await keep(ctx, "ZZ UX TEST ledger.pdf", "whole");
    await saveBackupSchedule(ctx, { enabled: true, frequency: "DAILY", time: "02:30", keep: 1 });
    const system = makeSystemCtx(workspaceId, "Scheduled backup", BACKUP_SYSTEM_GRANTS);
    const runDue = async () => {
      await db.backupSchedule.updateMany({ where: { workspaceId }, data: { nextRunAt: new Date(Date.now() - 1000) } });
      expect(await runDueBackupSchedule(system, new Date())).toBe("ran");
      return (await db.workspaceBackup.findFirstOrThrow({ where: { workspaceId }, orderBy: { createdAt: "desc" } })).id;
    };
    const whole = await runDue();
    expect(await loadBackupNotices(ctx)).toEqual([]);
    await writeFile(path, "damaged");
    const second = await runDue();
    const third = await runDue();
    expect([await statusOf(whole), await statusOf(second), await statusOf(third)]).toEqual(["COMPLETED", "DELETED", "COMPLETED"]);
    const [notice] = await loadBackupNotices(ctx);
    expect(notice).toMatchObject({ id: "backup-files", title: "The last backup is not complete" });
    expect(notice.text).toContain("The last backup with every file is from");
    // Once a backup has every file again, the old one may go.
    await writeFile(path, "whole");
    const fourth = await runDue();
    expect([await statusOf(whole), await statusOf(third), await statusOf(fourth)]).toEqual(["DELETED", "DELETED", "COMPLETED"]);
    expect(await loadBackupNotices(ctx)).toEqual([]);
    expect(await pruneWorkspaceBackups(ctx, 1)).toBe(0);
  }, TIMEOUT);
});

describe("a restore over a damaged file", () => {
  it("replaces it with the backup's copy and names it", async () => {
    const { workspaceId, ctx } = await seed("backup-replace");
    const bad = await keep(ctx, "ZZ UX TEST ledger.pdf", "whole");
    const good = await keep(ctx, "ZZ UX TEST good.pdf", "good");
    const backup = await createWorkspaceBackup(ctx, {});
    await writeFile(bad, "the bad! bytes");
    const report = await restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect([await text(bad), await text(good)]).toEqual(["whole", "good"]);
    expect(report.notices).toContain("Files that were damaged or changed on disk were replaced by the copies in this backup: ZZ UX TEST ledger.pdf.");
    expect((await filesOf(workspaceId)).filter((name) => name.endsWith(".part"))).toEqual([]);
  }, TIMEOUT);

  it("tells which file it could not replace, since the records are already back", async () => {
    const { ctx } = await seed("backup-replace-fails");
    const bad = await keep(ctx, "ZZ UX TEST ledger.pdf", "whole");
    const backup = await createWorkspaceBackup(ctx, {});
    await writeFile(bad, "bad");
    const start = LocalDiskProvider.prototype.startFile;
    vi.spyOn(LocalDiskProvider.prototype, "startFile").mockImplementation(async function (this: LocalDiskProvider, key: string) {
      return { ...(await start.call(this, key)), replace: () => Promise.reject(new Error("no rights")) };
    });
    const report = await restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect(await text(bad)).toBe("bad");
    expect(report.notices.join(" ")).toContain("could not be replaced and are still as they were: ZZ UX TEST ledger.pdf.");
  }, TIMEOUT);
});

describe("a restore that runs out of disk while files are put back", () => {
  it("says that nothing was changed, and leaves rows and files as they were", async () => {
    const { workspaceId, ctx } = await seed("backup-disk-full");
    const damaged = await keep(ctx, "ZZ UX TEST damaged.pdf", "whole");
    const lost = await keep(ctx, "ZZ UX TEST lost.pdf", "lost");
    const backup = await createWorkspaceBackup(ctx, {});
    await writeFile(damaged, "bad");
    await rm(lost);
    await db.company.create({ data: { workspaceId, uen: "202012345L", name: "ZZ UX TEST later" } });
    const start = LocalDiskProvider.prototype.startFile;
    vi.spyOn(LocalDiskProvider.prototype, "startFile").mockImplementation(async function (this: LocalDiskProvider, key: string) {
      if (key.includes("lost")) throw Object.assign(new Error("no space left on device"), { code: "ENOSPC" });
      return start.call(this, key);
    });
    await expect(restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" })).rejects.toThrow("The restore failed and nothing was changed");
    expect(await text(damaged)).toBe("bad");
    expect(await db.company.count({ where: { workspaceId } })).toBe(1);
    expect((await filesOf(workspaceId)).filter((name) => name.endsWith(".part"))).toEqual([]);
  }, TIMEOUT);
});

describe("a finished backup with more records than a restore opens", () => {
  it("is refused by the restore exactly when the backup list warns of it", async () => {
    const { ctx } = await seed("backup-too-many-rows");
    const backup = await createWorkspaceBackup(ctx, {});
    const size = Number(backup.databaseSizeBytes);
    expect(size).toBeGreaterThan(0);
    process.env.RESTORE_MAX_BYTES = String(size - 1);
    expect(backupRows([backup])[0].errorMessage).toContain("larger than the restore limit");
    await expect(restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" })).rejects.toThrow("larger than the restore limit");
    process.env.RESTORE_MAX_BYTES = String(size);
    expect(backupRows([backup])[0].errorMessage).toBeNull();
    await expect(previewWorkspaceRestore(ctx, { backupId: backup.id })).resolves.toBeTruthy();
  }, TIMEOUT);
});

describe("a backup that cannot be recorded", () => {
  it("is closed as failed by the next run of the job when a restore cut it off", async () => {
    const { workspaceId, ctx } = await seed("backup-cut-off");
    // The restore starts while the backup reads its own file back, so neither "finished" nor "failed" can be written.
    hash.before = () => setRestoreMarker(workspaceId);
    await createWorkspaceBackup(ctx, {}).catch(() => undefined);
    hash.before = async () => undefined;
    await clearRestoreMarker(workspaceId);
    const row = () => db.workspaceBackup.findFirstOrThrow({ where: { workspaceId }, select: { status: true, errorMessage: true } });
    expect((await row()).status).toBe("IN_PROGRESS");
    await workspaceBackupsJob().catch(() => undefined);
    expect(await row()).toEqual({ status: "FAILED", errorMessage: INTERRUPTED_MESSAGE });
    expect(await filesOf(workspaceId)).toEqual([]);
  }, TIMEOUT);

  it("leaves no file behind when its checksum cannot be read", async () => {
    const { workspaceId, ctx } = await seed("backup-checksum");
    hash.before = () => Promise.reject(new Error("read error"));
    expect((await createWorkspaceBackup(ctx, {})).status).toBe("FAILED");
    expect(await filesOf(workspaceId)).toEqual([]);
  }, TIMEOUT);
});
