import "./load-test-env";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeFixtureBackup } from "../../scripts/migration/fixture/backup/make-fixture-backup";
import { readFixtureSourceKey } from "../../scripts/migration/fixture/lib/fixture-source-key";
import { TMP_DIR } from "../../scripts/migration/fixture/lib/fixture-paths";
import { openClient } from "../../scripts/migration/fixture/lib/open-client";
import { runOakcloudImport } from "../../scripts/migration/migrate/run-oakcloud-import";
import type { OakcloudImportReport } from "../../scripts/migration/migrate/report/oakcloud-import-report";
import { readAvailableFixtureUrl } from "../migration/oakcloud-backup/fixture-available";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const fixtureUrl = await readAvailableFixtureUrl();
const PASSWORD = "made-up-import-password-1";
const WORKSPACE_IDS = ["fx_tenant_01", "fx_tenant_02"];

// Counts are scoped to the fixture workspaces and the fixture email domain, so other test files writing at the same time cannot move them.
const inWs = (self = false) => (self ? { id: { in: WORKSPACE_IDS } } : { workspaceId: { in: WORKSPACE_IDS } });

describe.skipIf(fixtureUrl === null)("runOakcloudImport on the fixture backup (test database)", () => {
  let prisma: Awaited<ReturnType<typeof loadDb>>;
  let dir = "";
  let staging = "";
  let backup = "";

  async function loadDb() {
    return (await import("@/lib/db/client")).db;
  }

  async function removeImported(): Promise<void> {
    const memberships = await prisma.membership.findMany({ where: { workspaceId: { in: WORKSPACE_IDS } }, select: { userId: true } });
    for (const id of WORKSPACE_IDS) if (await prisma.workspace.findUnique({ where: { id }, select: { id: true } })) await deleteTestWorkspace(prisma, id);
    for (const { userId } of memberships) await prisma.user.delete({ where: { id: userId } }).catch(() => undefined);
  }

  async function counts(): Promise<number[]> {
    return Promise.all([
      prisma.workspace.count({ where: inWs(true) }),
      prisma.user.count({ where: { email: { endsWith: "fixture.example" } } }),
      prisma.membership.count({ where: inWs() }),
      prisma.company.count({ where: inWs() }),
      prisma.storedFile.count({ where: inWs() }),
      prisma.auditLog.count({ where: inWs() }),
    ]);
  }

  // Backup-lock tests write an audit row into every workspace; hold their mutex while counts are compared.
  async function locked(run: () => Promise<void>): Promise<void> {
    const release = await holdBackupLockMutex();
    try {
      await run();
    } finally {
      await release();
    }
  }

  const importNow = (dryRun: boolean): Promise<OakcloudImportReport> =>
    runOakcloudImport({ backupPath: backup, password: PASSWORD, dryRun, stagingRoot: staging });

  beforeAll(async () => {
    prisma = await loadDb();
    dir = mkdtempSync(join(tmpdir(), "oakimport-it-"));
    staging = join(dir, "staging");
    backup = join(dir, "fixture.oakbackup");
    const client = await openClient(fixtureUrl ?? "");
    try {
      await makeFixtureBackup({
        client,
        keyText: await readFixtureSourceKey(),
        password: PASSWORD,
        uploadRoot: join(TMP_DIR, "uploads"),
        outPath: backup,
        workDir: join(dir, "work"),
      });
    } finally {
      await client.end();
    }
    await removeImported();
  }, 120_000);

  afterAll(async () => {
    await removeImported();
    rmSync(dir, { recursive: true, force: true });
    await prisma.$disconnect();
  }, 120_000);

  it("a dry run reads everything, writes nothing and verifies nothing", () => locked(async () => {
    const before = await counts();
    const report = await importNow(true);
    expect(report.dryRun).toBe(true);
    expect(report.blockers).toEqual([]);
    expect(report.workspaces.map((w) => w.id)).toEqual(WORKSPACE_IDS);
    expect(report.workspaces[0].modules.map((m) => m.module)).toEqual(["identity", "crm", "setup", "work", "docs", "esigning", "forms", "money", "audit"]);
    expect(report.workspaces.every((w) => w.verify === undefined)).toBe(true);
    expect(await counts()).toEqual(before);
    expect(readdirSync(staging)).toEqual([]);
  }), 120_000);

  it("imports both workspaces and verifies each; a second run changes nothing", () => locked(async () => {
    const first = await importNow(false);
    expect(first.blockers).toEqual([]);
    expect(first.schemaCheck.ok).toBe(true);
    expect(first.workspaces).toHaveLength(2);
    for (const ws of first.workspaces) expect(ws.verify).toMatchObject({ passed: true, unexpected: 0 });
    expect(await prisma.workspace.count({ where: { id: { in: WORKSPACE_IDS } } })).toBe(2);
    expect(await prisma.company.count({ where: { workspaceId: WORKSPACE_IDS[0] } })).toBeGreaterThan(0);
    const afterFirst = await counts();

    const second = await importNow(false);
    expect(second.blockers).toEqual([]);
    for (const ws of second.workspaces) expect(ws.verify?.passed).toBe(true);
    expect(await counts()).toEqual(afterFirst);
    expect(readdirSync(staging)).toEqual([]);
  }), 240_000);

  it("a report holds no ID number and no connector secret", async () => {
    const text = JSON.stringify(await importNow(true));
    expect(text).not.toMatch(/\b[STFGM]\d{7}[A-Z]\b/i);
    expect(text).not.toContain("sk-or-fixture");
    expect(text).not.toContain("sk-ant-fixture");
    expect(text).not.toContain(PASSWORD);
  }, 120_000);
});
