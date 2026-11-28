import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { POST as uploadPost } from "@/app/(staff)/setup/backup/import/upload/route";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

// POST /setup/backup/import/upload, the staff route: refusals (no session, a declared length over the limit refused
// before the body is read, no body, a signed-in person without backup:update) and one happy path through the route's
// POST export. The cross-site, server-action and service-level checks are in oakcloud-import-upload.test.ts.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

const ENV_KEYS = ["OAKCLOUD_IMPORT_ENABLED", "OAKCLOUD_IMPORT_MAX_BYTES", "STORAGE_PATH"] as const;
const saved: Record<string, string | undefined> = {};
let storage: string;
let ws: TestWorkspace;
let ctx: Ctx;
let readOnlyCtx: Ctx;

const sameOrigin = { "sec-fetch-site": "same-origin" };

function bodyOf(text: string): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });
}

async function importRowCount(): Promise<number> {
  return db.oakcloudImport.count({ where: { startedInWorkspaceId: ws.workspaceId } });
}

beforeAll(async () => {
  for (const key of ENV_KEYS) saved[key] = process.env[key];
  storage = await mkdtemp(join(tmpdir(), "oakimport-refuse-"));
  process.env.STORAGE_PATH = storage;
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  ws = await createTestWorkspace(db, "oakcloud-upload-refuse");
  const user = await makeUser({ name: "Mei Ling Tan" });
  const writer = await makeRole(ws.workspaceId, [["backup", "UPDATE"]]);
  const reader = await makeRole(ws.workspaceId, [["backup", "READ"]]);
  ctx = personCtx(user.id, ws.workspaceId, writer.id);
  readOnlyCtx = personCtx(user.id, ws.workspaceId, reader.id);
});

beforeEach(() => {
  mocks.requireCtx.mockResolvedValue(ctx);
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  process.env.OAKCLOUD_IMPORT_MAX_BYTES = "1000";
});

afterAll(async () => {
  await db.oakcloudImport.deleteMany({ where: { startedInWorkspaceId: ws.workspaceId } });
  await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
  await rm(storage, { recursive: true, force: true });
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("POST /setup/backup/import/upload refusals", () => {
  it("answers 401 with no session, and stores nothing", async () => {
    mocks.requireCtx.mockRejectedValue(new Error("no session"));
    const before = await importRowCount();
    const res = await uploadPost(
      new Request("http://localhost/setup/backup/import/upload", { method: "POST", headers: sameOrigin, body: bodyOf("OAKBAK01x"), duplex: "half" } as RequestInit),
    );
    expect(res.status).toBe(401);
    expect(await importRowCount()).toBe(before);
  });

  it("answers 413 for a declared length over the limit before it reads the body", async () => {
    const before = await importRowCount();
    const res = await uploadPost(
      new Request("http://localhost/setup/backup/import/upload", { method: "POST", headers: { ...sameOrigin, "content-length": "5000" } }),
    );
    expect(res.status).toBe(413);
    expect(await importRowCount()).toBe(before);
  });

  it("answers 400 for a POST with no body", async () => {
    const res = await uploadPost(new Request("http://localhost/setup/backup/import/upload", { method: "POST", headers: sameOrigin }));
    expect(res.status).toBe(400);
  });

  it("answers 200 and an import id for a same-origin upload by a person with backup:update", async () => {
    mocks.requireCtx.mockResolvedValue(ctx);
    const res = await uploadPost(
      new Request("http://localhost/setup/backup/import/upload", {
        method: "POST",
        headers: { ...sameOrigin, "x-oakbackup-name": encodeURIComponent("Kopi Lane.oakbackup") },
        body: bodyOf("OAKBAK01kopi"),
        duplex: "half",
      } as RequestInit),
    );
    expect(res.status).toBe(200);
    const answer = (await res.json()) as { ok: boolean; id: string };
    expect(answer.ok).toBe(true);
    expect(await db.oakcloudImport.findUnique({ where: { id: answer.id } })).not.toBeNull();
  });

  it("answers 403 for a signed-in person without backup:update, and stores nothing", async () => {
    mocks.requireCtx.mockResolvedValue(readOnlyCtx);
    const before = await importRowCount();
    const res = await uploadPost(
      new Request("http://localhost/setup/backup/import/upload", { method: "POST", headers: { ...sameOrigin, "content-length": "9" }, body: bodyOf("OAKBAK01x"), duplex: "half" } as RequestInit),
    );
    expect(res.status).toBe(403);
    expect(await importRowCount()).toBe(before);
  });
});
