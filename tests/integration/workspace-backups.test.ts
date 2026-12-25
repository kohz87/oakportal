import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, NotFoundError, ValidationError } from "@/lib/errors";
import { readBackupManifest } from "@/lib/backup/read-backup-manifest";
import { BACKUP_SYSTEM_GRANTS } from "@/server/backups/backup-system-grants";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { deleteWorkspaceBackup } from "@/server/backups/delete-workspace-backup";
import { downloadWorkspaceBackup } from "@/server/backups/download-workspace-backup";
import { listWorkspaceBackups } from "@/server/backups/list-workspace-backups";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { pruneWorkspaceBackups } from "@/server/backups/prune-workspace-backups";
import { runDueBackupSchedule } from "@/server/backups/run-due-backup-schedule";
import { saveBackupSchedule } from "@/server/backups/save-backup-schedule";
import { bytesFrom } from "../helpers/old-backup/bytes-from";
import { entriesOf } from "../helpers/old-backup/entries-of";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

let db: PrismaClient;
let storageDir: string;
const created: string[] = [];
const READ_ONLY = [["backup", "READ"]] as const;
const FULL = [
  ["backup", "READ"],
  ["backup", "CREATE"],
  ["backup", "UPDATE"],
  ["backup", "DELETE"],
] as const;

async function personFor(label: string, grants: readonly (readonly [string, string])[]): Promise<{ ws: TestWorkspace; ctx: Ctx }> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, grants as [string, "READ" | "CREATE" | "UPDATE" | "DELETE"][]);
  return { ws, ctx: personCtx(user.id, ws.workspaceId, role.id) };
}

async function addConnector(workspaceId: string, name: string): Promise<void> {
  await db.connector.create({
    data: { workspaceId, type: "AI", name, provider: "openrouter", configEncrypted: "v1:not-a-real-secret" },
  });
}

let releaseMutex: () => Promise<void>;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backups-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, 120_000);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("workspace backups", () => {
  it("writes a completed backup that holds the workspace rows and reads back", async () => {
    const { ws, ctx } = await personFor("backup-ok", FULL);
    await addConnector(ws.workspaceId, "Kopi Lane AI");
    const row = await createWorkspaceBackup(ctx, { name: "Kopi Lane before filing" });
    expect(row.status).toBe("COMPLETED");
    expect(row.storedFileId).toBeTruthy();
    expect(row.totalSizeBytes > BigInt(0)).toBe(true);
    const download = await downloadWorkspaceBackup(ctx, { backupId: row.id });
    const manifest = await readBackupManifest(entriesOf(await bytesFrom(download.stream)));
    expect(manifest.workspaceId).toBe(ws.workspaceId);
    expect(manifest.models.Connector).toBe(1);
    expect(manifest.models.WorkspaceBackup).toBeUndefined();
    expect(download.fileName.endsWith(".tar.gz")).toBe(true);
  });

  it("previews a restore by comparing counts, and changes nothing", async () => {
    const { ws, ctx } = await personFor("backup-preview", FULL);
    await addConnector(ws.workspaceId, "Kopi Lane AI");
    const row = await createWorkspaceBackup(ctx, {});
    await addConnector(ws.workspaceId, "Harbourline AI");
    const preview = await previewWorkspaceRestore(ctx, { backupId: row.id });
    expect(preview.models.find((m) => m.model === "Connector")).toMatchObject({ inBackup: 1, current: 2, change: -1 });
    expect(await db.connector.count({ where: { workspaceId: ws.workspaceId } })).toBe(2);
  });

  it("refuses a backup for a reader without backup:create, and an agent", async () => {
    const { ws, ctx } = await personFor("backup-perm", READ_ONLY);
    await expect(createWorkspaceBackup(ctx, {})).rejects.toBeInstanceOf(PermissionError);
    const writer = await personFor("backup-agent", FULL);
    await expect(createWorkspaceBackup({ ...writer.ctx, actor: "agent" }, {})).rejects.toBeInstanceOf(PermissionError);
    expect(ws.workspaceId).toBeTruthy();
  });

  it("does not show another workspace's backup", async () => {
    const owner = await personFor("backup-owner", FULL);
    const row = await createWorkspaceBackup(owner.ctx, {});
    const other = await personFor("backup-other", READ_ONLY);
    await expect(downloadWorkspaceBackup(other.ctx, { backupId: row.id })).rejects.toBeInstanceOf(NotFoundError);
    const ownList = await listWorkspaceBackups(other.ctx);
    expect(ownList.map((b) => b.id)).not.toContain(row.id);
  });

  it("deletes a backup and its stored file, and leaves it out of the list", async () => {
    const { ctx } = await personFor("backup-delete", FULL);
    const row = await createWorkspaceBackup(ctx, {});
    expect(row.storedFileId).toBeTruthy();
    await deleteWorkspaceBackup(ctx, { backupId: row.id });
    expect((await listWorkspaceBackups(ctx)).map((b) => b.id)).not.toContain(row.id);
    expect(await db.storedFile.findUnique({ where: { id: row.storedFileId! } })).toBeNull();
    await expect(deleteWorkspaceBackup(ctx, { backupId: row.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("keeps only the newest backups when pruning", async () => {
    const { ctx } = await personFor("backup-prune", FULL);
    for (let i = 0; i < 3; i++) await createWorkspaceBackup(ctx, { name: "Backup " + i, backupType: "SCHEDULED" });
    const removed = await pruneWorkspaceBackups(ctx, 2);
    expect(removed).toBe(1);
    expect((await listWorkspaceBackups(ctx)).length).toBe(2);
  });

  it("saves a schedule in Singapore time and runs it when due", async () => {
    const { ws, ctx } = await personFor("backup-schedule", FULL);
    const saved = await saveBackupSchedule(ctx, { enabled: true, frequency: "DAILY", time: "02:30", keep: 2 });
    expect(saved.cronPattern).toBe("30 2 * * *");
    expect(saved.nextRunAt!.getTime()).toBeGreaterThan(Date.now());
    await expect(saveBackupSchedule(ctx, { enabled: true, frequency: "DAILY", time: "02:30", keep: 0 })).rejects.toBeInstanceOf(ValidationError);
    expect(await runDueBackupSchedule(ctx, new Date())).toBe("not-due");

    await db.backupSchedule.updateMany({ where: { workspaceId: ws.workspaceId }, data: { nextRunAt: new Date(Date.now() - 1000) } });
    const systemCtx = makeSystemCtx(ws.workspaceId, "Scheduled backup", BACKUP_SYSTEM_GRANTS);
    expect(await runDueBackupSchedule(systemCtx, new Date())).toBe("ran");
    const after = await db.backupSchedule.findFirst({ where: { workspaceId: ws.workspaceId } });
    expect(after?.lastBackupId).toBeTruthy();
    expect(after?.nextRunAt!.getTime()).toBeGreaterThan(Date.now());
    const backups = await listWorkspaceBackups(ctx);
    expect(backups.some((b) => b.backupType === "SCHEDULED" && b.status === "COMPLETED")).toBe(true);
  });
});
