import "./load-test-env";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { startOakcloudPreview } from "@/server/migration-import/preview/start-oakcloud-preview";
import { startOakcloudImport } from "@/server/migration-import/import/start-oakcloud-import";
import { removeOakcloudImportFile } from "@/server/migration-import/remove/remove-oakcloud-import-file";
import { uploadOakcloudBackup } from "@/server/migration-import/upload/upload-oakcloud-backup";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const mocks = vi.hoisted(() => ({ runOakcloudImport: vi.fn() }));
vi.mock("@/server/migration-import/run/oakcloud-import-engine", () => ({ runOakcloudImport: mocks.runOakcloudImport }));

// A made-up password. It must never appear in the database or the audit log.
const PASSWORD = "Harbourline test password 4417";

let storage: string;
let ws: TestWorkspace;
let ctx: Ctx;
const created: string[] = [];

// BigInt columns cannot go through JSON.stringify as they are.
function dump(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => (typeof item === "bigint" ? item.toString() : item));
}

function bodyOf(text: string): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });
}

function reportFor(opts: { dryRun: boolean; blockers?: string[] }): OakcloudImportReport {
  return {
    backupId: "bk_made_up_1",
    backupName: "Kopi Lane weekly backup",
    createdAt: "2026-11-26T10:00:00Z",
    dryRun: opts.dryRun,
    schemaCheck: { ok: true, unknownMigrations: [], missingMigrations: [] },
    workspaces: [
      {
        id: "ws_kopi",
        name: "Kopi Lane Holdings",
        slug: "kopi-lane",
        modules: [{ module: "contacts", read: 12, written: 12, skipped: 0, warnings: [] }],
        verify: opts.dryRun ? undefined : { passed: true, unexpected: 0, summary: "All rows match." },
      },
    ],
    lockedSecrets: 1,
    skippedFiles: 0,
    blockers: opts.blockers ?? [],
    warnings: [],
  };
}

async function upload(text: string): Promise<string> {
  const row = await uploadOakcloudBackup(ctx, { body: bodyOf(text), fileName: "Kopi Lane.oakbackup", declaredBytes: null });
  created.push(ws.workspaceId);
  return row.id;
}

async function finishedPreview(importId: string): Promise<void> {
  const started = await startOakcloudPreview(ctx, { importId, password: PASSWORD });
  if (started.kind !== "started") throw new Error("expected the preview to start");
  await started.finished;
}

beforeAll(async () => {
  storage = await mkdtemp(join(tmpdir(), "oakimport-run-"));
  process.env.STORAGE_PATH = storage;
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  ws = await createTestWorkspace(db, "oakcloud-run");
  created.push(ws.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, [["backup", "UPDATE"]]);
  ctx = personCtx(user.id, ws.workspaceId, role.id);
});

afterAll(async () => {
  await db.oakcloudImport.deleteMany({ where: { startedInWorkspaceId: ws.workspaceId } });
  await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
  await rm(storage, { recursive: true, force: true });
  delete process.env.OAKCLOUD_IMPORT_ENABLED;
});

describe("Oakcloud import preview and import", () => {
  it("previews a backup into a report, and the password never reaches the database or the audit log", async () => {
    mocks.runOakcloudImport.mockResolvedValueOnce(reportFor({ dryRun: true }));
    const id = await upload("OAKBAK01clean");
    await finishedPreview(id);
    expect(mocks.runOakcloudImport).toHaveBeenLastCalledWith(expect.objectContaining({ dryRun: true, password: PASSWORD }));
    const row = await db.oakcloudImport.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe("PREVIEWED");
    expect(row.dryRunReport).toEqual(JSON.parse(JSON.stringify(reportFor({ dryRun: true }))));
    expect(row.progressJson).toBeNull();
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: { startsWith: "OAKCLOUD_IMPORT_" } } });
    expect(audit.map((entry) => entry.action)).toEqual(expect.arrayContaining(["OAKCLOUD_IMPORT_PREVIEW_STARTED", "OAKCLOUD_IMPORT_PREVIEW_FINISHED"]));
    expect(dump(row)).not.toContain(PASSWORD);
    expect(dump(audit)).not.toContain(PASSWORD);
  });

  it("refuses the import while the preview has blockers", async () => {
    mocks.runOakcloudImport.mockResolvedValueOnce(reportFor({ dryRun: true, blockers: ["Two workspaces share a slug."] }));
    const id = await upload("OAKBAK01blocked");
    await finishedPreview(id);
    await expect(startOakcloudImport(ctx, { importId: id, password: PASSWORD, confirmation: "IMPORT" })).rejects.toThrow(ValidationError);
    expect(mocks.runOakcloudImport.mock.calls.some((call) => call[0].dryRun === false)).toBe(false);
  });

  it("needs the word IMPORT typed exactly, then runs the import and records the final report", async () => {
    const id = (await db.oakcloudImport.findFirstOrThrow({ where: { startedInWorkspaceId: ws.workspaceId, status: "PREVIEWED" }, orderBy: { createdAt: "asc" } })).id;
    await expect(startOakcloudImport(ctx, { importId: id, password: PASSWORD, confirmation: "import" })).rejects.toThrow(ValidationError);
    mocks.runOakcloudImport.mockResolvedValueOnce(reportFor({ dryRun: false }));
    const started = await startOakcloudImport(ctx, { importId: id, password: PASSWORD, confirmation: "IMPORT" });
    expect(started.kind).toBe("started");
    if (started.kind === "started") await started.finished;
    const row = await db.oakcloudImport.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe("DONE");
    expect(row.finalReport).not.toBeNull();
    expect(mocks.runOakcloudImport).toHaveBeenLastCalledWith(expect.objectContaining({ dryRun: false, password: PASSWORD }));
  });

  it("allows a re-run of a finished import", async () => {
    const id = (await db.oakcloudImport.findFirstOrThrow({ where: { startedInWorkspaceId: ws.workspaceId, status: "DONE" } })).id;
    mocks.runOakcloudImport.mockResolvedValueOnce(reportFor({ dryRun: false }));
    const started = await startOakcloudImport(ctx, { importId: id, password: PASSWORD, confirmation: "IMPORT" });
    if (started.kind === "started") await started.finished;
    expect((await db.oakcloudImport.findUniqueOrThrow({ where: { id } })).status).toBe("DONE");
  });

  it("allows only one preview or import at a time across the install", async () => {
    mocks.runOakcloudImport.mockResolvedValueOnce(reportFor({ dryRun: true }));
    const id = await upload("OAKBAK01lock");
    const lock = await acquireInstallImportLock();
    expect(lock).not.toBeNull();
    try {
      const busy = await startOakcloudPreview(ctx, { importId: id, password: PASSWORD });
      expect(busy.kind).toBe("busy");
      expect((await db.oakcloudImport.findUniqueOrThrow({ where: { id } })).status).toBe("UPLOADED");
    } finally {
      await lock?.release();
    }
    await finishedPreview(id);
    expect((await db.oakcloudImport.findUniqueOrThrow({ where: { id } })).status).toBe("PREVIEWED");
  });

  it("records a failed run with a short code and keeps the password out of the row and the audit log", async () => {
    mocks.runOakcloudImport.mockRejectedValueOnce(new Error("could not open with " + PASSWORD));
    const id = await upload("OAKBAK01fail");
    await finishedPreview(id);
    const row = await db.oakcloudImport.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe("FAILED");
    expect(row.errorCode).toBe("run_failed");
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, resourceId: id } });
    expect(audit.map((entry) => entry.action)).toContain("OAKCLOUD_IMPORT_PREVIEW_FAILED");
    expect(dump(row)).not.toContain(PASSWORD);
    expect(dump(audit)).not.toContain(PASSWORD);
  });

  it("removes the stored file, keeps the row and its report, and then refuses the import", async () => {
    const id = (await db.oakcloudImport.findFirstOrThrow({ where: { startedInWorkspaceId: ws.workspaceId, status: "DONE" } })).id;
    const before = await db.oakcloudImport.findUniqueOrThrow({ where: { id } });
    const storedFile = join(storage, before.storedPath ?? "");
    await stat(storedFile);
    const after = await removeOakcloudImportFile(ctx, id);
    expect(after.storedPath).toBeNull();
    expect(after.finalReport).not.toBeNull();
    await expect(stat(storedFile)).rejects.toThrow();
    await expect(startOakcloudImport(ctx, { importId: id, password: PASSWORD, confirmation: "IMPORT" })).rejects.toThrow(ValidationError);
  });

  it("says in the audit entry that the record is kept, and mentions no report for a file that was never previewed", async () => {
    const id = await upload("OAKBAK01never-previewed");
    await removeOakcloudImportFile(ctx, id);
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.workspaceId, resourceId: id, action: "OAKCLOUD_IMPORT_FILE_REMOVED" } });
    expect(entry.summary).toContain("The import record is kept.");
    expect(entry.summary).not.toContain("report");
  });

  it("refuses an agent and a switched-off feature", async () => {
    const id = await upload("OAKBAK01agent");
    const agent: Ctx = { userId: null, workspaceId: ws.workspaceId, roleId: null, actor: "agent", channel: "mcp" };
    await expect(startOakcloudPreview(agent, { importId: id, password: PASSWORD })).rejects.toThrow(PermissionError);
    process.env.OAKCLOUD_IMPORT_ENABLED = "false";
    try {
      await expect(startOakcloudPreview(ctx, { importId: id, password: PASSWORD })).rejects.toThrow(PermissionError);
    } finally {
      process.env.OAKCLOUD_IMPORT_ENABLED = "true";
    }
  });
});
