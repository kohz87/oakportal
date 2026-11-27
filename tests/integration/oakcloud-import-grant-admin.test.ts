import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { grantImporterAdmin } from "@/server/migration-import/run/grant-importer-admin";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";

let ws: TestWorkspace;
let userId = "";

function report(workspaceId: string, dryRun = false): OakcloudImportReport {
  return {
    backupId: "b1",
    backupName: "Kopi Lane backup",
    createdAt: "2026-11-27T00:00:00.000Z",
    dryRun,
    schemaCheck: { ok: true, unknownMigrations: [], missingMigrations: [] },
    workspaces: [{ id: "tenant-1", name: "Kopi Lane Holdings", slug: "kopi-lane", workspaceId, modules: [{ module: "crm", read: 1, written: 1, skipped: 0, warnings: [] }] }],
    lockedSecrets: 0,
    skippedFiles: 0,
    blockers: [],
    warnings: [],
  };
}

beforeAll(async () => {
  ws = await createTestWorkspace(db, "grant-admin");
  await db.role.create({ data: { workspaceId: ws.workspaceId, name: "Admin", description: "Test admin", isSystem: true } });
  userId = (await makeUser({ name: "Mei Ling Tan" })).id;
});

afterAll(async () => {
  await db.membership.deleteMany({ where: { workspaceId: ws.workspaceId } });
  await deleteTestWorkspace(db, ws.workspaceId);
});

describe("grantImporterAdmin", () => {
  it("adds nobody on a dry run", async () => {
    expect(await grantImporterAdmin(userId, report(ws.workspaceId, true))).toEqual([]);
    expect(await db.membership.count({ where: { workspaceId: ws.workspaceId } })).toBe(0);
  });

  it("makes the person who started the import an Admin, audits it and says so; a second call changes nothing", async () => {
    const lines = await grantImporterAdmin(userId, report(ws.workspaceId));
    expect(lines).toEqual(["You were added as Admin of Kopi Lane Holdings."]);
    const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId: ws.workspaceId } }, include: { role: true } });
    expect(member?.status).toBe("ACTIVE");
    expect(member?.role.name).toBe("Admin");
    expect(await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "OAKCLOUD_IMPORT_ADMIN_ADDED" } })).toBe(1);
    expect(await grantImporterAdmin(userId, report(ws.workspaceId))).toEqual([]);
    expect(await db.membership.count({ where: { workspaceId: ws.workspaceId } })).toBe(1);
  });

  it("does nothing when the import has no starter (null)", async () => {
    expect(await grantImporterAdmin(null, report(ws.workspaceId))).toEqual([]);
  });
});
