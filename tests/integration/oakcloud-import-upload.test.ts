import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError, ConflictError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { handleOakcloudUpload } from "@/server/migration-import/upload/handle-oakcloud-upload";
import { uploadOakcloudBackup } from "@/server/migration-import/upload/upload-oakcloud-backup";
import { pickStagedOakbackup } from "@/server/migration-import/staged/pick-staged-oakbackup";
import { listStagedOakbackups } from "@/server/migration-import/staged/list-staged-oakbackups";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

const ENV_KEYS = ["OAKCLOUD_IMPORT_ENABLED", "OAKCLOUD_IMPORT_MAX_BYTES", "STORAGE_PATH"] as const;
const saved: Record<string, string | undefined> = {};
let storage: string;
let ws: TestWorkspace;
let ctx: Ctx;
let noPermissionCtx: Ctx;
const created: string[] = [];

function bodyOf(...chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

function importsFolderFiles(): Promise<string[]> {
  return readdir(join(storage, "imports")).catch(() => []);
}

beforeAll(async () => {
  for (const key of ENV_KEYS) saved[key] = process.env[key];
  storage = await mkdtemp(join(tmpdir(), "oakimport-upload-"));
  process.env.STORAGE_PATH = storage;
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  ws = await createTestWorkspace(db, "oakcloud-upload");
  created.push(ws.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(ws.workspaceId, [["backup", "UPDATE"]]);
  const readOnly = await makeRole(ws.workspaceId, [["backup", "READ"]]);
  ctx = personCtx(user.id, ws.workspaceId, role.id);
  noPermissionCtx = personCtx(user.id, ws.workspaceId, readOnly.id);
});

beforeEach(() => {
  mocks.requireCtx.mockResolvedValue(ctx);
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
});

afterAll(async () => {
  await db.oakcloudImport.deleteMany({ where: { startedInWorkspaceId: { in: created } } });
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storage, { recursive: true, force: true });
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("Oakcloud import upload", () => {
  it("streams a file with the magic to imports/<id>.oakbackup, hashes it and audits start and finish", async () => {
    const text = "OAKBAK01payload-part-1-part-2";
    const row = await uploadOakcloudBackup(ctx, {
      body: bodyOf("OAKBAK01", "payload-part-1", "-part-2"),
      fileName: "Harbourline Logistics.oakbackup",
      declaredBytes: null,
    });
    expect(row.status).toBe("UPLOADED");
    expect(row.fileName).toBe("Harbourline-Logistics.oakbackup");
    expect(row.storedPath).toBe("imports/" + row.id + ".oakbackup");
    expect(row.startedInWorkspaceId).toBe(ws.workspaceId);
    expect(row.startedById).toBe(ctx.userId);
    expect(row.sha256).toBe(createHash("sha256").update(text).digest("hex"));
    expect(row.sizeBytes).toBe(BigInt(text.length));
    expect((await readFile(join(storage, row.storedPath ?? ""))).toString()).toBe(text);
    expect((await importsFolderFiles()).some((name) => name.endsWith(".part"))).toBe(false);

    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: { startsWith: "OAKCLOUD_IMPORT_UPLOAD" } } });
    const actions = audit.map((entry) => entry.action);
    expect(actions).toContain("OAKCLOUD_IMPORT_UPLOAD_STARTED");
    expect(actions).toContain("OAKCLOUD_IMPORT_UPLOAD_FINISHED");
    expect(audit.find((entry) => entry.action === "OAKCLOUD_IMPORT_UPLOAD_FINISHED")?.resourceId).toBe(row.id);
  });

  it("refuses a body without the magic, leaves no file and audits the failure", async () => {
    const before = (await importsFolderFiles()).length;
    await expect(
      uploadOakcloudBackup(ctx, { body: bodyOf("NOT A BACKUP FILE"), fileName: "fake.oakbackup", declaredBytes: null }),
    ).rejects.toThrow(ValidationError);
    expect((await importsFolderFiles()).length).toBe(before);
    expect((await importsFolderFiles()).some((name) => name.endsWith(".part"))).toBe(false);
    const failed = await db.auditLog.findFirst({
      where: { workspaceId: ws.workspaceId, action: "OAKCLOUD_IMPORT_UPLOAD_FAILED" },
    });
    expect(failed).not.toBeNull();
  });

  it("refuses an upload past OAKCLOUD_IMPORT_MAX_BYTES while it streams", async () => {
    process.env.OAKCLOUD_IMPORT_MAX_BYTES = "10";
    try {
      await expect(
        uploadOakcloudBackup(ctx, { body: bodyOf("OAKBAK01", "0123456789"), fileName: "big.oakbackup", declaredBytes: null }),
      ).rejects.toThrow(ValidationError);
    } finally {
      delete process.env.OAKCLOUD_IMPORT_MAX_BYTES;
    }
  });

  it("is off when OAKCLOUD_IMPORT_ENABLED is false", async () => {
    process.env.OAKCLOUD_IMPORT_ENABLED = "false";
    await expect(
      uploadOakcloudBackup(ctx, { body: bodyOf("OAKBAK01x"), fileName: "a.oakbackup", declaredBytes: null }),
    ).rejects.toThrow(PermissionError);
  });

  it("needs backup:update in the workspace", async () => {
    await expect(
      uploadOakcloudBackup(noPermissionCtx, { body: bodyOf("OAKBAK01x"), fileName: "a.oakbackup", declaredBytes: null }),
    ).rejects.toThrow(PermissionError);
  });

  it("refuses an agent, even with the permission", async () => {
    const agent: Ctx = { userId: null, workspaceId: ws.workspaceId, roleId: null, actor: "agent", channel: "mcp" };
    await expect(
      uploadOakcloudBackup(agent, { body: bodyOf("OAKBAK01x"), fileName: "a.oakbackup", declaredBytes: null }),
    ).rejects.toThrow(PermissionError);
  });

  it("route handler refuses cross-site posts before reading the body", async () => {
    const res = await handleOakcloudUpload(
      new Request("http://localhost/setup/backup/import/upload", {
        method: "POST",
        headers: { "sec-fetch-site": "cross-site" },
        body: bodyOf("OAKBAK01x"),
        duplex: "half",
      } as RequestInit),
    );
    expect(res.status).toBe(403);
  });

  it("route handler answers 404 when the feature is off and 403 for server action calls", async () => {
    process.env.OAKCLOUD_IMPORT_ENABLED = "false";
    const off = await handleOakcloudUpload(
      new Request("http://localhost/setup/backup/import/upload", { method: "POST", headers: { "sec-fetch-site": "same-origin" }, body: "x" }),
    );
    expect(off.status).toBe(404);
    process.env.OAKCLOUD_IMPORT_ENABLED = "true";
    const action = await handleOakcloudUpload(
      new Request("http://localhost/setup/backup/import/upload", {
        method: "POST",
        headers: { "sec-fetch-site": "same-origin", "next-action": "abc" },
        body: "x",
      }),
    );
    expect(action.status).toBe(403);
  });

  it("route handler streams a same-origin upload and answers with the import id", async () => {
    const res = await handleOakcloudUpload(
      new Request("http://localhost/setup/backup/import/upload", {
        method: "POST",
        headers: { "sec-fetch-site": "same-origin", "x-oakbackup-name": encodeURIComponent("Kopi Lane.oakbackup") },
        body: bodyOf("OAKBAK01", "kopi"),
        duplex: "half",
      } as RequestInit),
    );
    expect(res.status).toBe(200);
    const answer = (await res.json()) as { ok: boolean; id: string };
    expect(answer.ok).toBe(true);
    const row = await db.oakcloudImport.findUnique({ where: { id: answer.id } });
    expect(row?.fileName).toBe("Kopi-Lane.oakbackup");
  });

  it("picks a file copied into the imports folder once, and refuses a second pick of it", async () => {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(join(storage, "imports"), { recursive: true });
    await writeFile(join(storage, "imports", "Manual-Copy.oakbackup"), "OAKBAK01manual");
    const listed = await listStagedOakbackups(ctx);
    expect(listed).toContainEqual({ name: "Manual-Copy.oakbackup", sizeBytes: 14 });
    const row = await pickStagedOakbackup(ctx, "Manual-Copy.oakbackup");
    expect(row.storedPath).toBe("imports/Manual-Copy.oakbackup");
    await expect(pickStagedOakbackup(ctx, "Manual-Copy.oakbackup")).rejects.toThrow(ConflictError);
    await expect(pickStagedOakbackup(ctx, "../escape.oakbackup")).rejects.toThrow(ValidationError);
    await writeFile(join(storage, "imports", "Not-A-Backup.oakbackup"), "plain text");
    await expect(pickStagedOakbackup(ctx, "Not-A-Backup.oakbackup")).rejects.toThrow(ValidationError);
    await writeFile(join(storage, "imports", "Own-Backup.oakbackup"), "OAKBKLK1payload");
    await expect(pickStagedOakbackup(ctx, "Own-Backup.oakbackup")).rejects.toThrow("This is an Oakportal backup.");
  });
});
