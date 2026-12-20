import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";

// The ACRA mirror and its sync state are not part of a workspace backup, and a restore leaves the current rows alone.
holdFixtureLock();

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { restoreBackupAction } from "@/app/(staff)/setup/backup/actions/restore-backup-action";

const TIMEOUT = 120_000;
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
let releaseMutex: () => Promise<void>;
let storageDir: string;
let full: Ctx;
let workspaceId: string;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-acra-"));
  process.env.STORAGE_PATH = storageDir;
  const ws = await makeWorkspace("backup-acra");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, FULL as unknown as [string, "READ"][]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  full = personCtx(user.id, ws.id, role.id);
  await db.company.create({ data: { workspaceId, uen: "201812345K", name: "ZZ UX TEST ACRA BACKUP PTE. LTD." } });
  await db.acraEntity.createMany({
    data: ["ZZ0000001A", "ZZ0000002B", "ZZ0000003C"].map((uen) => ({ workspaceId, uen, entityName: "ZZ UX TEST " + uen, entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01T00:00:00Z" })),
  });
  await db.acraSyncState.create({ data: { workspaceId, id: "main", collectionLastUpdatedAt: "2026-12-01T00:00:00Z", entityCount: 3, lastCompletedAt: new Date() } });
}, 120_000);

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("a workspace backup and the ACRA mirror", () => {
  it("does not carry the mirror or its state, and a restore leaves the current mirror as it is", async () => {
    const backup = await createWorkspaceBackup(full, { name: "ZZ UX TEST acra mirror" });
    const row = await db.workspaceBackup.findUniqueOrThrow({ where: { id: backup.id } });
    const models = (row.manifestJson as { models: Record<string, number> }).models;
    expect(models.Company).toBe(1);
    expect(models).not.toHaveProperty("AcraEntity");
    expect(models).not.toHaveProperty("AcraSyncState");

    await db.acraEntity.update({ where: { workspaceId_uen: { workspaceId, uen: "ZZ0000001A" } }, data: { entityName: "ZZ UX TEST CHANGED AFTER BACKUP" } });
    await db.acraEntity.create({ data: { workspaceId, uen: "ZZ0000004D", entityName: "ZZ UX TEST ADDED AFTER BACKUP", entityStatus: "Live Company", entityType: "Local Company", dataAsOf: "2026-12-01T00:00:00Z" } });
    mocks.requireCtx.mockResolvedValue(full);
    const result = await restoreBackupAction(backup.id, "", "RESTORE");
    expect(result.ok).toBe(true);

    expect(await db.acraEntity.count({ where: { workspaceId } })).toBe(4);
    expect((await db.acraEntity.findFirstOrThrow({ where: { workspaceId, uen: "ZZ0000001A" } })).entityName).toBe("ZZ UX TEST CHANGED AFTER BACKUP");
    expect((await db.acraSyncState.findFirstOrThrow({ where: { workspaceId, id: "main" } })).entityCount).toBe(3);
  }, TIMEOUT);
});
