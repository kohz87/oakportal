import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { upsertRoles } from "../../prisma/seed-data/roles";

// A restore must never re-fire an automation: it comes back paused, with its unmatched events and open steps closed.
holdFixtureLock();

const workspaces: string[] = [];
let storageDir: string;
let releaseMutex: () => Promise<void>;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-automation-restore-"));
  process.env.STORAGE_PATH = storageDir;
}, 120_000);

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
}, 120_000);

describe("restoring a backup with automations", () => {
  it("leaves every automation paused and its open work closed", async () => {
    const staff = await makeVaultUser("au-restore", [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]]);
    const { workspaceId } = staff;
    workspaces.push(workspaceId);
    const roleIds = await upsertRoles(db, new Map([["restore", workspaceId]]));
    const automation = await makeAutomation({ workspaceId, ownerId: staff.userId, trigger: "COMPANY_CREATED" });
    const event = await db.automationEvent.create({
      data: { workspaceId, trigger: "COMPANY_CREATED", eventKey: "company:ZZ_restore", subjectId: "ZZ_restore", actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    const run = await db.automationRun.create({ data: { workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: {}, facts: {} } });
    await db.automationStepRun.create({ data: { workspaceId, runId: run.id, position: 1, actionType: "AI_REVIEW", effectKey: "ZZ_restore_step" } });

    const backup = await createWorkspaceBackup(staff.ctx, { name: "ZZ UX TEST automations" });
    await restoreWorkspaceBackup(staff.ctx, { backupId: backup.id, confirm: "RESTORE" });

    // Permission rows are in no backup, so a backup of any age leaves the grants of the install as they are.
    expect(await db.rolePermission.count({ where: { roleId: roleIds.get("restore:Admin"), resource: "automations" } })).toBe(5);
    expect(await db.automation.findMany({ where: { workspaceId }, select: { status: true, pausedReason: true } })).toEqual([{ status: "PAUSED", pausedReason: "Restored from a backup" }]);
    expect((await db.automationEvent.findFirstOrThrow({ where: { workspaceId } })).status).toBe("SKIPPED");
    const closed = await db.automationStepRun.findFirstOrThrow({ where: { workspaceId } });
    expect(closed.status).toBe("NEEDS_ATTENTION");
    expect(closed.finishedAt).not.toBeNull();
    expect((await db.automationRun.findFirstOrThrow({ where: { workspaceId } })).status).toBe("NEEDS_ATTENTION");
  }, 120_000);

  it("brings back the automation rows of the backup and removes those made after it", async () => {
    const fx = await makeResponseFixture("au-restore-rows", [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]]);
    const { workspaceId, formId, staff } = fx;
    workspaces.push(workspaceId);
    const automation = await makeAutomation({ workspaceId, ownerId: staff.userId, trigger: "FORM_SUBMITTED", formId });
    const stepRow = await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
    const event = await db.automationEvent.create({
      data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:ZZ_rows", subjectId: "ZZ_rows", formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    const run = await db.automationRun.create({ data: { workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: {}, facts: {} } });
    const stepRun = await db.automationStepRun.create({ data: { workspaceId, runId: run.id, position: 1, actionType: "AI_REVIEW", effectKey: "ZZ_rows_step" } });

    const backup = await createWorkspaceBackup(staff.ctx, { name: "ZZ UX TEST automation rows" });
    await db.automationStepRun.delete({ where: { id: stepRun.id } });
    await db.automationRun.delete({ where: { id: run.id } });
    const extra = await makeAutomation({ workspaceId, ownerId: staff.userId, trigger: "COMPANY_CREATED" });
    await restoreWorkspaceBackup(staff.ctx, { backupId: backup.id, confirm: "RESTORE" });

    expect(await db.automation.findMany({ where: { workspaceId }, select: { id: true, status: true, formId: true } })).toEqual([{ id: automation.id, status: "PAUSED", formId }]);
    expect(await db.automation.count({ where: { id: extra.id } })).toBe(0);
    expect((await db.automationStep.findMany({ where: { workspaceId } })).map((row) => row.id)).toEqual([stepRow.id]);
    expect((await db.automationEvent.findMany({ where: { workspaceId } })).map((row) => [row.id, row.status])).toEqual([[event.id, "SKIPPED"]]);
    expect((await db.automationRun.findMany({ where: { workspaceId } })).map((row) => [row.id, row.status])).toEqual([[run.id, "NEEDS_ATTENTION"]]);
    expect((await db.automationStepRun.findMany({ where: { workspaceId } })).map((row) => [row.id, row.status])).toEqual([[stepRun.id, "NEEDS_ATTENTION"]]);
    expect(await db.form.count({ where: { id: formId, workspaceId } })).toBe(1);
  }, 120_000);
});
