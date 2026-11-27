import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { grantImporterAdmin } from "@/server/migration-import/run/grant-importer-admin";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";

let created: TestWorkspace;
let existing: TestWorkspace;
let fakeAdmin: TestWorkspace;
let home: TestWorkspace;
let userId = "";
let ctx: Ctx;

function report(workspaceId: string, flags: { created: boolean }, dryRun = false): OakcloudImportReport {
  return {
    backupId: "b1",
    backupName: "Kopi Lane backup",
    createdAt: "2026-11-27T00:00:00.000Z",
    dryRun,
    schemaCheck: { ok: true, unknownMigrations: [], missingMigrations: [] },
    workspaces: [
      { id: "tenant-1", name: "Kopi Lane Holdings", slug: "kopi-lane", workspaceId, created: flags.created, existed: !flags.created, modules: [{ module: "crm", read: 1, written: 1, skipped: 0, warnings: [] }] },
    ],
    lockedSecrets: 0,
    skippedFiles: 0,
    blockers: [],
    warnings: [],
  };
}

beforeAll(async () => {
  created = await createTestWorkspace(db, "grant-created");
  existing = await createTestWorkspace(db, "grant-existing");
  fakeAdmin = await createTestWorkspace(db, "grant-fake");
  home = await createTestWorkspace(db, "grant-home");
  await db.role.create({ data: { workspaceId: created.workspaceId, name: "Admin", description: "Test admin", isSystem: true } });
  await db.role.create({ data: { workspaceId: existing.workspaceId, name: "Admin", description: "Test admin", isSystem: true } });
  await db.role.create({ data: { workspaceId: fakeAdmin.workspaceId, name: "Admin", description: "From Oakcloud", isSystem: false } });
  userId = (await makeUser({ name: "Mei Ling Tan" })).id;
  ctx = { userId, workspaceId: home.workspaceId, roleId: null, actor: "person", channel: "portal" };
});

afterAll(async () => {
  for (const ws of [created, existing, fakeAdmin, home]) {
    await db.membership.deleteMany({ where: { workspaceId: ws.workspaceId } });
    await deleteTestWorkspace(db, ws.workspaceId);
  }
});

describe("grantImporterAdmin", () => {
  it("adds nobody on a dry run", async () => {
    expect(await grantImporterAdmin(ctx, report(created.workspaceId, { created: true }, true))).toEqual([]);
    expect(await db.membership.count({ where: { workspaceId: created.workspaceId } })).toBe(0);
  });

  it("never grants in a workspace that already existed, and says who to ask", async () => {
    const lines = await grantImporterAdmin(ctx, report(existing.workspaceId, { created: false }));
    expect(lines).toEqual(["You were not added to Kopi Lane Holdings: it already existed. Ask an Admin of Kopi Lane Holdings to add you."]);
    expect(await db.membership.count({ where: { workspaceId: existing.workspaceId } })).toBe(0);
  });

  it("does not use a role that is only named Admin", async () => {
    const lines = await grantImporterAdmin(ctx, report(fakeAdmin.workspaceId, { created: true }));
    expect(lines[0]).toContain("has no Admin role");
    expect(await db.membership.count({ where: { workspaceId: fakeAdmin.workspaceId } })).toBe(0);
  });

  it("makes the importer Admin of a created workspace, audits it in both workspaces; a second call changes nothing", async () => {
    const lines = await grantImporterAdmin(ctx, report(created.workspaceId, { created: true }));
    expect(lines).toEqual(["You were added as Admin of Kopi Lane Holdings."]);
    const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId: created.workspaceId } }, include: { role: true } });
    expect(member?.status).toBe("ACTIVE");
    expect(member?.role.isSystem).toBe(true);
    expect(await db.auditLog.count({ where: { workspaceId: created.workspaceId, action: "OAKCLOUD_IMPORT_ADMIN_ADDED" } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId: home.workspaceId, action: "OAKCLOUD_IMPORT_ADMIN_ADDED" } })).toBe(1);
    expect(await grantImporterAdmin(ctx, report(created.workspaceId, { created: true }))).toEqual([]);
    expect(await db.membership.count({ where: { workspaceId: created.workspaceId } })).toBe(1);
  });

  it("does nothing when the importer has no user id", async () => {
    expect(await grantImporterAdmin({ ...ctx, userId: null }, report(created.workspaceId, { created: true }))).toEqual([]);
  });
});
