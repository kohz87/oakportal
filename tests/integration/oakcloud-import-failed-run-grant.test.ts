import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { importWorkspace } from "../../scripts/migration/migrate/import/import-workspace";
import type { SourcePort } from "../../scripts/migration/migrate/source/source-port";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { findEarlierImporter } from "@/server/migration-import/run/find-earlier-importer";
import { grantFailedRunWorkspaces } from "@/server/migration-import/run/grant-failed-run-workspaces";
import { grantImporterAdmin } from "@/server/migration-import/run/grant-importer-admin";
import { recordCreatedWorkspace } from "@/server/migration-import/run/record-created-workspace";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The first module fails after the workspace was created.
vi.mock("../../scripts/migration/migrate/modules/registry", () => ({
  MODULES: [{ name: "identity", run: async () => Promise.reject(new Error("module failed after the workspace was created")) }],
}));

const tenantId = randomUUID();
const slug = "test-failgrant-" + uniqueSuffix();
let home: TestWorkspace;
let importerId = "";
let ctx: Ctx;
const importIds: string[] = [];

function reportOf(entry: OakcloudImportReport["workspaces"][number]): OakcloudImportReport {
  return {
    backupId: "b1", backupName: "Kopi Lane backup", createdAt: "2026-11-27T00:00:00.000Z", dryRun: false,
    schemaCheck: { ok: true, unknownMigrations: [], missingMigrations: [] },
    workspaces: [entry], lockedSecrets: 0, skippedFiles: 0, blockers: [], warnings: [],
  };
}

beforeAll(async () => {
  home = await createTestWorkspace(db, "failgrant-home");
  importerId = (await makeUser({ name: "Mei Ling Tan" })).id;
  ctx = { userId: importerId, workspaceId: home.workspaceId, roleId: null, actor: "person", channel: "portal" };
});

afterAll(async () => {
  await db.oakcloudImport.deleteMany({ where: { id: { in: importIds } } });
  for (const id of [tenantId, home.workspaceId]) {
    await db.membership.deleteMany({ where: { workspaceId: id } });
    await deleteTestWorkspace(db, id).catch(() => undefined);
  }
});

describe("a failed import run that created a workspace", () => {
  it("keeps the workspace on the report entry and still makes the importer Admin", async () => {
    const created: string[] = [];
    const blockers: string[] = [];
    const { entry, migrated } = await importWorkspace({
      source: {} as SourcePort, files: null, target: db, tenant: { id: tenantId, name: "Kopi Lane Holdings", slug },
      dryRun: false, blockers, onModuleDone: () => undefined, onWorkspaceCreated: async (id) => void created.push(id),
    });
    expect(migrated).toBeNull();
    expect(blockers[0]).toContain("the import stopped");
    expect(created).toEqual([tenantId]);
    expect(entry).toMatchObject({ workspaceId: tenantId, created: true, existed: false, modules: [] });
    const lines = await grantImporterAdmin(ctx, reportOf(entry));
    expect(lines).toEqual(["You were added as Admin of Kopi Lane Holdings."]);
    const member = await db.membership.findUnique({ where: { userId_workspaceId: { userId: importerId, workspaceId: tenantId } }, include: { role: true } });
    expect(member?.role.isSystem).toBe(true);
  });

  it("grants the importer when the run ended with no report at all", async () => {
    await db.membership.deleteMany({ where: { workspaceId: tenantId } });
    expect(await grantFailedRunWorkspaces(ctx, [tenantId])).toEqual(["You were added as Admin of Kopi Lane Holdings."]);
    expect(await db.membership.count({ where: { workspaceId: tenantId } })).toBe(1);
  });

  it("on a re-run, grants only the person recorded as the creator, never the one clicking now", async () => {
    await db.membership.deleteMany({ where: { workspaceId: tenantId } });
    const sha256 = "a".repeat(64);
    const creatorId = (await makeUser({ name: "Daniel Koh" })).id;
    const earlierRow = await db.oakcloudImport.create({ data: { fileName: "kopi.oakbackup", sizeBytes: BigInt(10), sha256, status: "FAILED", importedById: creatorId } });
    const currentRow = await db.oakcloudImport.create({ data: { fileName: "kopi.oakbackup", sizeBytes: BigInt(10), sha256, status: "IMPORTING", importedById: importerId } });
    importIds.push(earlierRow.id, currentRow.id);
    await recordCreatedWorkspace(earlierRow.id, tenantId, creatorId);
    expect(await findEarlierImporter(sha256, tenantId)).toBe(creatorId);
    expect(await findEarlierImporter("b".repeat(64), tenantId)).toBeNull();
    const rerun = reportOf({ id: tenantId, name: "Kopi Lane Holdings", slug, workspaceId: tenantId, created: false, existed: true, modules: [{ module: "crm", read: 1, written: 1, skipped: 0, warnings: [] }] });
    const ask = "You were not added to Kopi Lane Holdings: it already existed. Ask an Admin of Kopi Lane Holdings to add you.";
    expect(await grantImporterAdmin(ctx, rerun)).toEqual([ask]);
    expect(await grantImporterAdmin(ctx, rerun, { backupSha256: sha256, importId: currentRow.id })).toEqual([
      "The person who ran the earlier import of this backup was added as Admin of Kopi Lane Holdings.",
      ask,
    ]);
    expect(await db.membership.findUnique({ where: { userId_workspaceId: { userId: importerId, workspaceId: tenantId } } })).toBeNull();
    expect(await db.membership.findUnique({ where: { userId_workspaceId: { userId: creatorId, workspaceId: tenantId } } })).not.toBeNull();
  });

  it("does not count the current row as an earlier run, and does not re-add a creator an Admin removed on purpose", async () => {
    const sha256 = "c".repeat(64);
    const row = await db.oakcloudImport.create({ data: { fileName: "kopi2.oakbackup", sizeBytes: BigInt(10), sha256, status: "FAILED", importedById: importerId } });
    importIds.push(row.id);
    await recordCreatedWorkspace(row.id, tenantId, importerId);
    expect(await findEarlierImporter(sha256, tenantId)).toBe(importerId);
    expect(await findEarlierImporter(sha256, tenantId, row.id)).toBeNull();
    // The recorded creator is a different person than the one clicking; an Admin already runs the workspace (the earlier test added one).
    const other = await db.oakcloudImport.create({ data: { fileName: "kopi3.oakbackup", sizeBytes: BigInt(10), sha256, status: "FAILED", importedById: importerId } });
    importIds.push(other.id);
    const rerun = reportOf({ id: tenantId, name: "Kopi Lane Holdings", slug, workspaceId: tenantId, created: false, existed: true, modules: [] });
    expect(await grantImporterAdmin(ctx, rerun, { backupSha256: sha256, importId: other.id })).toEqual([
      "You were not added to Kopi Lane Holdings: it already existed. Ask an Admin of Kopi Lane Holdings to add you.",
    ]);
    expect(await db.membership.findUnique({ where: { userId_workspaceId: { userId: importerId, workspaceId: tenantId } } })).toBeNull();
  });
});
