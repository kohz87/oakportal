import "./load-test-env";
import { createHash, randomBytes } from "node:crypto";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { INTERRUPTED_MESSAGE } from "@/lib/backup/fail-interrupted-backups";
import { backupRunLock } from "@/lib/backup/backup-run-lock";
import { recoverAfterCrash } from "@/lib/backup/recover-after-crash";
import type { Ctx } from "@/lib/ctx/types";
import { runJob } from "@/lib/jobs/run-job";
import { registerJob } from "@/lib/jobs/registry";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { partKey } from "@/lib/storage/part-key";
import { storeFile } from "@/lib/storage/store-file";
import { HOUR_MS, MINUTE_MS } from "@/lib/time/ms-constants";
import { workspaceBackupsJob } from "@/lib/jobs/jobs/workspace-backups";
import { backupStorageKey } from "@/server/backups/backup-storage-key";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { saveBackupSchedule } from "@/server/backups/save-backup-schedule";
import { loadBackupNotices } from "@/server/home/load-backup-notices";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { loadTestDb } from "./helpers/test-db";
holdFixtureLock();

const TIMEOUT = 240_000;
const MB = 1024 * 1024;
const ACTIONS = ["READ", "CREATE", "UPDATE", "DELETE"] as const;

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
const created: string[] = [];

async function seed(label: string): Promise<{ workspaceId: string; ctx: Ctx }> {
  const { workspaceId } = await createTestWorkspace(db, label);
  created.push(workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, ACTIONS.map((action) => ["backup", action]));
  await makeMembership(user.id, workspaceId, role.id);
  return { workspaceId, ctx: personCtx(user.id, workspaceId, role.id) };
}

async function keep(ctx: Ctx, name: string, bytes: Uint8Array): Promise<{ id: string; path: string }> {
  const { id } = await storeFile(ctx, { name, mimeType: "application/pdf", bytes });
  const { storageKey } = await db.storedFile.findUniqueOrThrow({ where: { id } });
  return { id, path: join(storageDir, storageKey) };
}

const sha256Hex = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const isThere = (path: string) => access(path).then(() => true, () => false);

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-reliability-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("a backup larger than one upload may be", () => {
  it("is made, and gives every lost file back byte for byte", async () => {
    const { workspaceId, ctx } = await seed("backup-large");
    const files = await Promise.all([1, 2, 3].map((n) => keep(ctx, "ZZ UX TEST " + n + ".pdf", randomBytes(20 * MB))));
    const before = await Promise.all(files.map(async (file) => sha256Hex(await readFile(file.path))));
    const backup = await createWorkspaceBackup(ctx, {});
    expect(backup.errorMessage).toBeNull();
    expect(backup.status).toBe("COMPLETED");
    expect(Number(backup.totalSizeBytes)).toBeGreaterThan(50 * MB);
    for (const file of files) await rm(file.path);
    await db.storedFile.deleteMany({ where: { workspaceId, id: files[0].id } });
    await restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect(await Promise.all(files.map(async (file) => sha256Hex(await readFile(file.path))))).toEqual(before);
    expect(await db.storedFile.count({ where: { id: { in: files.map((file) => file.id) } } })).toBe(3);
  }, TIMEOUT);
});

describe("a stored file that cannot be used", () => {
  it("is left out and named when its bytes have changed", async () => {
    const { ctx } = await seed("backup-damaged");
    await keep(ctx, "ZZ UX TEST good.pdf", Buffer.from("good"));
    const bad = await keep(ctx, "ZZ UX TEST ledger.pdf", Buffer.from("ledger"));
    await writeFile(bad.path, "leDger");
    const backup = await createWorkspaceBackup(ctx, {});
    expect(backup).toMatchObject({ status: "COMPLETED", filesCount: 1, manifestJson: { missingFiles: [{ storedFileId: bad.id, reason: "damaged" }] } });
    expect(backup.errorMessage).toContain("ZZ UX TEST ledger.pdf");
  }, TIMEOUT);

  it("makes the backup fail when the disk or the rights refuse, since the file may be whole", async () => {
    const { ctx } = await seed("backup-rights");
    const file = await keep(ctx, "ZZ UX TEST locked away.pdf", Buffer.from("whole"));
    // A folder in its place: a read error that is neither "not there" nor a wrong checksum, also for root.
    await rm(file.path);
    await mkdir(file.path);
    const backup = await createWorkspaceBackup(ctx, {});
    expect(backup).toMatchObject({ status: "FAILED", storedFileId: null });
    expect(backup.errorMessage).toBeTruthy();
  }, TIMEOUT);
});

describe("a scheduled backup that fails", () => {
  it("fails its job, is tried again in an hour three times, then waits for its next turn, and recovers", async () => {
    const { workspaceId, ctx } = await seed("backup-retry");
    expect((await loadBackupNotices(ctx)).map((n) => n.title)).toEqual(["This workspace is not backed up"]);
    await saveBackupSchedule(ctx, { enabled: true, frequency: "WEEKLY", time: "02:30", keep: 2 });
    const file = await keep(ctx, "ZZ UX TEST.pdf", Buffer.from("whole"));
    await rm(file.path);
    await mkdir(file.path);
    const jobName = "zz-backups-" + workspaceId;
    registerJob(jobName, "0 0 * * *", workspaceBackupsJob);
    const runDue = async () => {
      // Only this workspace is due, whatever else the shared test database holds.
      await db.backupSchedule.updateMany({ where: { workspaceId: { not: workspaceId }, nextRunAt: { lte: new Date() } }, data: { isEnabled: false } });
      await db.backupSchedule.updateMany({ where: { workspaceId }, data: { nextRunAt: new Date(Date.now() - 1000) } });
      await runJob(jobName).catch(() => undefined);
      const run = await db.jobRun.findFirstOrThrow({ where: { name: jobName }, orderBy: { startedAt: "desc" } });
      const { nextRunAt } = await db.backupSchedule.findFirstOrThrow({ where: { workspaceId } });
      return { status: run.status, wait: nextRunAt!.getTime() - Date.now() };
    };
    for (let tries = 1; tries <= 4; tries++) {
      const { status, wait } = await runDue();
      expect(status).toBe("FAILED");
      if (tries < 4) expect(Math.abs(wait - HOUR_MS)).toBeLessThan(MINUTE_MS);
      // The weekly turn is more than an hour away, unless this test runs in that very hour.
      else expect(wait).toBeGreaterThan(0);
    }
    expect((await loadBackupNotices(ctx)).map((n) => n.title)).toEqual(["There is no good backup yet"]);
    await rm(file.path, { recursive: true });
    await writeFile(file.path, "whole");
    expect((await runDue()).status).toBe("SUCCEEDED");
    expect(await db.backupSchedule.findFirstOrThrow({ where: { workspaceId } })).toMatchObject({ consecutiveFailures: 0, lastError: null });
    expect(await loadBackupNotices(ctx)).toEqual([]);
  }, TIMEOUT);

  it("tells nobody who may not manage backups", async () => {
    const { workspaceId } = await seed("backup-notice-reader");
    const reader = await makeUser({ name: "Arun Nair" });
    const role = await makeRole(workspaceId, [["backup", "READ"]]);
    expect(await loadBackupNotices(personCtx(reader.id, workspaceId, role.id))).toEqual([]);
  }, TIMEOUT);
});

describe("after the server was stopped in the middle", () => {
  const openBackup = async (workspaceId: string) => {
    const row = await db.workspaceBackup.create({ data: { workspaceId, name: "ZZ UX TEST", backupType: "MANUAL", status: "IN_PROGRESS" }, select: { id: true, workspaceId: true, createdAt: true } });
    const { key } = backupStorageKey(row, false);
    const part = join(storageDir, partKey(key));
    await mkdir(dirname(part), { recursive: true });
    await writeFile(part, "half a backup");
    return { id: row.id, part };
  };
  const statusOf = async (id: string) => db.workspaceBackup.findUniqueOrThrow({ where: { id }, select: { status: true, errorMessage: true } });

  it("clears a restoring marker, closes cut-off backups with a sentence and removes their half file, but leaves a running one alone", async () => {
    const { workspaceId } = await seed("backup-crash");
    await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: new Date() } });
    const dead = await openBackup(workspaceId);
    const alive = await openBackup(workspaceId);
    await withAdvisoryLock(backupRunLock(alive.id), () => recoverAfterCrash(10));
    expect((await db.workspace.findUniqueOrThrow({ where: { id: workspaceId } })).restoringSince).toBeNull();
    expect(await statusOf(dead.id)).toEqual({ status: "FAILED", errorMessage: INTERRUPTED_MESSAGE });
    expect(await isThere(dead.part)).toBe(false);
    expect((await statusOf(alive.id)).status).toBe("IN_PROGRESS");
    expect(await isThere(alive.part)).toBe(true);
    await recoverAfterCrash(10);
    expect((await statusOf(alive.id)).status).toBe("FAILED");
  }, TIMEOUT);

  it("keeps the marker of a restore that is running in another process", async () => {
    const { workspaceId } = await seed("backup-crash-busy");
    const lock = await acquireInstallImportLock();
    try {
      await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: new Date() } });
      await recoverAfterCrash(1);
      expect((await db.workspace.findUniqueOrThrow({ where: { id: workspaceId } })).restoringSince).not.toBeNull();
    } finally {
      await lock!.release();
    }
  }, TIMEOUT);

  it("is called when the staff server starts, whether or not the scheduler is on", async () => {
    const { workspaceId } = await seed("backup-crash-start");
    await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: new Date() } });
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("SCHEDULER_ENABLED", "false");
    try {
      const { register } = await import("@/instrumentation");
      await register();
      await expect.poll(async () => (await db.workspace.findUniqueOrThrow({ where: { id: workspaceId } })).restoringSince, { timeout: 20_000 }).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  }, TIMEOUT);
});
