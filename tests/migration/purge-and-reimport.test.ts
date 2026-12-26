import "../integration/load-test-env";
import { existsSync, readdirSync } from "node:fs";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeFixtureBackup } from "../../scripts/migration/fixture/backup/make-fixture-backup";
import { TMP_DIR } from "../../scripts/migration/fixture/lib/fixture-paths";
import { readFixtureSourceKey } from "../../scripts/migration/fixture/lib/fixture-source-key";
import { openClient } from "../../scripts/migration/fixture/lib/open-client";
import { writeImportReport } from "../../scripts/migration/migrate/import/write-import-report";
import { runOakcloudImport } from "../../scripts/migration/migrate/run-oakcloud-import";
import type { OakcloudImportReport } from "../../scripts/migration/migrate/report/oakcloud-import-report";
import { purgeWorkspaceRun } from "../../scripts/migration/repair/lib/purge-workspace-run";
import { createTestWorkspace, type TestWorkspace } from "../integration/helpers/create-test-workspace";
import { deleteTestWorkspace } from "../integration/helpers/delete-test-workspace";
import { makeMembership } from "../integration/helpers/make-membership";
import { makeRole } from "../integration/helpers/make-role";
import { readAvailableFixtureUrl } from "./oakcloud-backup/fixture-available";
import { makeScratchDirs } from "./oakcloud-backup/scratch-dir";
import { holdFixtureLock } from "../helpers/with-fixture-lock";

const scratchDir = makeScratchDirs();
holdFixtureLock();

const fixtureUrl = await readAvailableFixtureUrl();
const PASSWORD = "made-up-purge-password-1";
const SLUGS = ["juniper-fixture", "other-fixture"];

let dir = "";
let backup = "";
let other: TestWorkspace | null = null;
const extraUserIds: string[] = [];

// A test file that sets the backup password at that moment writes an audit row in every workspace, also in this one
// (AuditLog_workspaceId_fkey). The purge is one transaction, so nothing was removed and it is run again. Rows of any other kind fail it.
async function purge(input: Parameters<typeof purgeWorkspaceRun>[1], tries = 3): Promise<Awaited<ReturnType<typeof purgeWorkspaceRun>>> {
  const since = new Date();
  try {
    return await purgeWorkspaceRun(db, input);
  } catch (err) {
    const rows = await db.auditLog.findMany({
      where: { workspace: { slug: input.workspaceSlug }, at: { gte: since } },
      select: { at: true, action: true, actorName: true, summary: true },
    });
    const byBackupLock = rows.length > 0 && rows.every((row) => row.action.startsWith("BACKUP_"));
    if (tries > 1 && byBackupLock && String(err).includes("AuditLog_workspaceId_fkey")) return purge(input, tries - 1);
    throw new Error("Purge failed. Audit rows written during it: " + JSON.stringify(rows) + ". " + String(err), { cause: err });
  }
}

async function leftovers(): Promise<void> {
  for (const slug of SLUGS) {
    if ((await db.workspace.findUnique({ where: { slug }, select: { id: true } })) === null) continue;
    await purge({ workspaceSlug: slug, dryRun: false, forceNotImported: true, reportsDir: dir, auditWorkspaceId: other?.workspaceId ?? null });
  }
}

async function importBackup(): Promise<OakcloudImportReport> {
  return runOakcloudImport({ backupPath: backup, password: PASSWORD, dryRun: false, stagingRoot: join(dir, "staging") });
}

// What each module of one workspace wrote, so two imports can be compared.
function written(report: OakcloudImportReport, slug: string): Record<string, number> {
  const entry = report.workspaces.find((w) => w.slug === slug);
  return Object.fromEntries((entry?.modules ?? []).map((m) => [m.module, m.written]));
}

describe.skipIf(fixtureUrl === null)("purge an imported workspace, then import it again", () => {
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "made-up-test-encryption-key-0123456789abcdef";
    dir = scratchDir();
    other = await createTestWorkspace(db, "purge-audit");
    const client = await openClient(fixtureUrl ?? "");
    try {
      backup = join(dir, "fixture.oakbackup");
      await makeFixtureBackup({ client, keyText: await readFixtureSourceKey(), password: PASSWORD, uploadRoot: join(TMP_DIR, "uploads"), outPath: backup, workDir: join(dir, "work") });
    } finally {
      await client.end();
    }
    await leftovers();
  }, 120_000);

  afterAll(async () => {
    await leftovers().catch(() => undefined);
    await db.user.deleteMany({ where: { id: { in: extraUserIds } } });
    if (other) await deleteTestWorkspace(db, other.workspaceId).catch(() => undefined);
    rmSync(dir, { recursive: true, force: true });
    await db.$disconnect();
  }, 120_000);

  it("removes the workspace completely and the same backup imports again with the same results", async () => {
    const first = await importBackup();
    expect(first.blockers).toEqual([]);
    for (const w of first.workspaces) expect(w.verify?.unexpected, w.slug).toBe(0);
    const juniper = first.workspaces.find((w) => w.slug === "juniper-fixture");
    expect(juniper).toBeDefined();
    const workspaceId = juniper?.workspaceId ?? "";
    const firstWritten = written(first, "juniper-fixture");
    expect(Object.values(firstWritten).reduce((a, b) => a + b, 0)).toBeGreaterThan(50);
    // The command-line import leaves a report file; that is the proof the workspace came from an import.
    await writeImportReport(dir, first);

    const members = await db.membership.findMany({ where: { workspaceId }, select: { userId: true } });
    expect(members.length).toBeGreaterThanOrEqual(2);
    const keeper = members[0].userId;
    const goner = members[1].userId;
    // The keeper also belongs to another workspace, so the purge must keep them.
    const role = await makeRole(other?.workspaceId ?? "", []);
    await makeMembership(keeper, other?.workspaceId ?? "", role.id);
    const storedBefore = await db.storedFile.count({ where: { workspaceId } });
    const folder = join(process.env.STORAGE_PATH ?? "", workspaceId);
    expect(storedBefore).toBeGreaterThan(0);
    expect(existsSync(folder)).toBe(true);
    const otherFixtureBefore = await db.company.count({ where: { workspace: { slug: "other-fixture" } } });
    const companiesBefore = await db.company.count({ where: { workspaceId } });
    expect(companiesBefore).toBeGreaterThan(0);

    const dry = await purge({ workspaceSlug: "juniper-fixture", dryRun: true, reportsDir: dir, auditWorkspaceId: other?.workspaceId });
    expect(await db.company.count({ where: { workspaceId } })).toBe(companiesBefore);
    expect(dry.files.removed).toBeGreaterThanOrEqual(storedBefore);

    const real = await purge({ workspaceSlug: "juniper-fixture", dryRun: false, reportsDir: dir, auditWorkspaceId: other?.workspaceId });
    // Another test running at the same time can write one more audit line for this workspace between the two counts
    // (a job that visits every workspace), so audit lines may only have grown; every other table is exact.
    const withoutAudit = (c: typeof dry.counts) => ({ ...c, deleted: c.deleted.filter((row) => row.table !== "AuditLog") });
    const auditLines = (c: typeof dry.counts) => c.deleted.find((row) => row.table === "AuditLog")?.count ?? 0;
    expect(withoutAudit(real.counts)).toEqual(withoutAudit(dry.counts));
    expect(auditLines(real.counts)).toBeGreaterThanOrEqual(auditLines(dry.counts));
    expect(real.users).toEqual(dry.users);
    expect(real.files).toEqual(dry.files);
    expect(real.users.keptWithOtherMembership).toBe(1);
    expect(await db.workspace.findUnique({ where: { id: workspaceId } })).toBeNull();
    expect(await db.user.findUnique({ where: { id: keeper } })).not.toBeNull();
    expect(await db.membership.count({ where: { userId: keeper, workspaceId: other?.workspaceId } })).toBe(1);
    expect(await db.user.findUnique({ where: { id: goner } })).toBeNull();
    expect(await db.storedFile.count({ where: { workspaceId } })).toBe(0);
    expect(existsSync(folder)).toBe(false);
    // The other imported workspace is untouched.
    expect(await db.company.count({ where: { workspace: { slug: "other-fixture" } } })).toBe(otherFixtureBefore);

    const second = await importBackup();
    expect(second.blockers).toEqual([]);
    for (const w of second.workspaces) expect(w.verify?.unexpected, w.slug).toBe(0);
    expect(await db.company.count({ where: { workspaceId } })).toBe(companiesBefore);
    expect(await db.storedFile.count({ where: { workspaceId } })).toBe(storedBefore);
    // Nothing was left behind: the second import writes what the first one did, except the person who was kept.
    const secondWritten = written(second, "juniper-fixture");
    for (const [module, count] of Object.entries(firstWritten)) {
      if (module === "identity") continue;
      expect(secondWritten[module], module).toBe(count);
    }
    expect(readdirSync(join(dir, "staging"))).toEqual([]);
  }, 600_000);
});
