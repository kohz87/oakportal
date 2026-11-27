import "../integration/load-test-env";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { purgeWorkspaceRun } from "../../scripts/migration/repair/lib/purge-workspace-run";
import { purgeFormatReport } from "../../scripts/migration/repair/lib/purge-format-report";
import { createTestWorkspace, type TestWorkspace } from "../integration/helpers/create-test-workspace";
import { deleteTestWorkspace } from "../integration/helpers/delete-test-workspace";
import { makeMembership } from "../integration/helpers/make-membership";
import { makeRole } from "../integration/helpers/make-role";
import { makeUser } from "../integration/helpers/make-user";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

let target: TestWorkspace;
let target2: TestWorkspace;
let audit: TestWorkspace;
let reportsDir = "";
let targetSlug = "";
const userIds: string[] = [];
let soloUser = "";
let sharedUser = "";
let referencedUser = "";
let fileKey = "";

async function counts(workspaceId: string): Promise<Record<string, number>> {
  const [company, role, membership, stored, rolePermission] = await Promise.all([
    db.company.count({ where: { workspaceId } }),
    db.role.count({ where: { workspaceId } }),
    db.membership.count({ where: { workspaceId } }),
    db.storedFile.count({ where: { workspaceId } }),
    db.rolePermission.count({ where: { role: { workspaceId } } }),
  ]);
  return { company, role, membership, stored, rolePermission };
}

beforeAll(async () => {
  reportsDir = await mkdtemp(join(tmpdir(), "purge-reports-"));
  target = await createTestWorkspace(db, "purge");
  target2 = await createTestWorkspace(db, "purge-other");
  audit = await createTestWorkspace(db, "purge-audit");
  targetSlug = (await db.workspace.findUniqueOrThrow({ where: { id: target.workspaceId } })).slug;
  const role = await makeRole(target.workspaceId, [["companies", "READ"], ["vault", "UPDATE"]]);
  const role2 = await makeRole(target2.workspaceId, []);
  soloUser = (await makeUser({ name: "Mei Ling Tan" })).id;
  sharedUser = (await makeUser({ name: "Daniel Ong" })).id;
  referencedUser = (await makeUser({ name: "Priya Nair" })).id;
  userIds.push(soloUser, sharedUser, referencedUser);
  for (const id of userIds) await makeMembership(id, target.workspaceId, role.id);
  await makeMembership(sharedUser, target2.workspaceId, role2.id);
  await db.company.create({ data: { workspaceId: target.workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd.", ownerUserId: soloUser } });
  await db.company.create({ data: { workspaceId: target.workspaceId, uen: "201604421M", name: "Harbourline Logistics Pte. Ltd." } });
  // Another workspace's company is owned by Priya, who therefore may not be deleted even though she has no other membership.
  await db.company.create({ data: { workspaceId: target2.workspaceId, uen: "200901234R", name: "Sunrise Bakery Pte. Ltd.", ownerUserId: referencedUser } });
  fileKey = target.workspaceId + "/2026/11/file-1-deed.pdf";
  await getStorageProvider().put(fileKey, new TextEncoder().encode("made-up bytes"));
  await getStorageProvider().put(target.workspaceId + "/2026/11/orphan.pdf", new TextEncoder().encode("stored before a failed row"));
  await db.storedFile.create({
    data: { workspaceId: target.workspaceId, storageKey: fileKey, name: "deed.pdf", mimeType: "application/pdf", sizeBytes: 13, sha256: "0".repeat(64), provider: "local" },
  });
});

afterAll(async () => {
  for (const ws of [target, target2, audit]) await deleteTestWorkspace(db, ws.workspaceId).catch(() => undefined);
  await db.user.deleteMany({ where: { id: { in: userIds } } });
  await rm(reportsDir, { recursive: true, force: true });
  await db.$disconnect();
});

const input = () => ({ workspaceSlug: targetSlug, reportsDir, auditWorkspaceId: audit.workspaceId });

describe("purgeWorkspaceRun", () => {
  it("refuses a workspace that no import record or report names, and changes nothing", async () => {
    await expect(purgeWorkspaceRun(db, { ...input(), dryRun: false })).rejects.toThrow(/not created by an Oakcloud import/);
    expect((await counts(target.workspaceId)).company).toBe(2);
  });

  it("refuses while an import or preview holds the install lock", async () => {
    const lock = await acquireInstallImportLock();
    expect(lock).not.toBeNull();
    try {
      await expect(purgeWorkspaceRun(db, { ...input(), dryRun: false, forceNotImported: true })).rejects.toThrow(/import or preview is running/);
      expect((await counts(target.workspaceId)).company).toBe(2);
    } finally {
      await lock?.release();
    }
  });

  it("a dry run counts and changes nothing; the real run then removes exactly those counts", async () => {
    const before = await counts(target.workspaceId);
    const dry = await purgeWorkspaceRun(db, { ...input(), dryRun: true, forceNotImported: true });
    expect(await counts(target.workspaceId)).toEqual(before);
    expect(await db.user.count({ where: { id: { in: userIds } } })).toBe(3);
    expect(existsSync(join(process.env.STORAGE_PATH ?? "", fileKey))).toBe(true);
    const tableCount = (table: string): number => dry.counts.deleted.find((d) => d.table === table)?.count ?? 0;
    expect(tableCount("Company")).toBe(2);
    expect(tableCount("Membership")).toBe(3);
    expect(tableCount("RolePermission")).toBe(2);
    expect(tableCount("StoredFile")).toBe(1);
    expect(tableCount("Workspace")).toBe(1);
    expect(dry.files.removed).toBe(2);
    expect(dry.users).toEqual({ deleted: 1, keptWithOtherMembership: 1, keptStillReferenced: 1 });

    const real = await purgeWorkspaceRun(db, { ...input(), dryRun: false, forceNotImported: true });
    expect(real.counts).toEqual(dry.counts);
    expect(real.users).toEqual(dry.users);
    expect(real.files.removed).toBe(dry.files.removed);
    expect(real.audit).toBe("written");
    expect(await db.workspace.findUnique({ where: { id: target.workspaceId } })).toBeNull();
    expect(await counts(target.workspaceId)).toEqual({ company: 0, role: 0, membership: 0, stored: 0, rolePermission: 0 });
    expect(existsSync(join(process.env.STORAGE_PATH ?? "", target.workspaceId))).toBe(false);
  });

  it("deletes the person who belonged only here and keeps the others", async () => {
    expect(await db.user.findUnique({ where: { id: soloUser } })).toBeNull();
    expect(await db.user.findUnique({ where: { id: sharedUser } })).not.toBeNull();
    expect(await db.membership.count({ where: { userId: sharedUser, workspaceId: target2.workspaceId } })).toBe(1);
    expect(await db.user.findUnique({ where: { id: referencedUser } })).not.toBeNull();
    // The other workspace's own data is untouched.
    expect((await counts(target2.workspaceId)).company).toBe(1);
  });

  it("writes one audit entry in the other workspace with counts only, and prints counts only", async () => {
    const entries = await db.auditLog.findMany({ where: { workspaceId: audit.workspaceId, action: "WORKSPACE_PURGED" } });
    expect(entries).toHaveLength(1);
    expect(entries[0].resourceId).toBe(target.workspaceId);
    const text = JSON.stringify(entries[0]);
    expect(text).not.toContain("Kopi Lane Holdings");
    const lines = purgeFormatReport({
      workspaceSlug: targetSlug,
      workspaceId: target.workspaceId,
      dryRun: false,
      counts: { deleted: [{ table: "Company", count: 2 }], cleared: 0 },
      users: { deleted: 1, keptWithOtherMembership: 1, keptStillReferenced: 1 },
      files: { removed: 2 },
      audit: "written",
    });
    expect(lines.join("\n")).toContain("Company: 2 row(s) removed");
  });

  it("says plainly when the workspace is gone", async () => {
    await expect(purgeWorkspaceRun(db, { ...input(), dryRun: true, forceNotImported: true })).rejects.toThrow(/No workspace has that slug/);
  });
});
