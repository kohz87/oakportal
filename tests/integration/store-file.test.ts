import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";

let db: PrismaClient;
let storeFile: typeof import("@/lib/storage/store-file").storeFile;
let readStoredFile: typeof import("@/lib/storage/read-file").readStoredFile;
let storageDir: string;
const created: string[] = [];

async function newWorkspace(label: string): Promise<TestWorkspace> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  return ws;
}

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-files-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  ({ storeFile } = await import("@/lib/storage/store-file"));
  ({ readStoredFile } = await import("@/lib/storage/read-file"));
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

describe("storeFile and readStoredFile", () => {
  it("stores bytes under the workspace key and records a StoredFile row", async () => {
    const ws = await newWorkspace("store-ok");
    const bytes = new TextEncoder().encode("Q3 statement for Harbourline Logistics");
    const file = await storeFile(ws.ctx, { name: "Harbourline Q3 statement.pdf", mimeType: "application/pdf", bytes });

    expect(file.workspaceId).toBe(ws.workspaceId);
    expect(file.storageKey.startsWith(ws.workspaceId + "/")).toBe(true);
    expect(file.storageKey).toMatch(/^[^/]+\/\d{4}\/\d{2}\/c[a-z0-9]+-Harbourline-Q3-statement\.pdf$/);
    expect(file.sizeBytes).toBe(bytes.byteLength);
    expect(file.sha256).toBe(createHash("sha256").update(bytes).digest("hex"));
    expect(file.provider).toBe("local");
    expect(Buffer.from(await readFile(join(storageDir, file.storageKey))).equals(Buffer.from(bytes))).toBe(true);

    const read = await readStoredFile(ws.ctx, file.id);
    expect(Buffer.from(read.bytes).toString("utf8")).toBe("Q3 statement for Harbourline Logistics");
  });

  it("keeps path tricks out of the storage key", async () => {
    const ws = await newWorkspace("store-name");
    const file = await storeFile(ws.ctx, {
      name: "../../etc/passwd",
      mimeType: "text/plain",
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(file.storageKey).not.toContain("..");
    expect(file.storageKey.endsWith("-etc-passwd")).toBe(true);
  });

  it("does not let another workspace read the file", async () => {
    const owner = await newWorkspace("store-owner");
    const other = await newWorkspace("store-other");
    const file = await storeFile(owner.ctx, {
      name: "contract.txt",
      mimeType: "text/plain",
      bytes: new Uint8Array([9, 9, 9]),
    });
    await expect(readStoredFile(other.ctx, file.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects empty files", async () => {
    const ws = await newWorkspace("store-empty");
    await expect(
      storeFile(ws.ctx, { name: "empty.txt", mimeType: "text/plain", bytes: new Uint8Array() }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
