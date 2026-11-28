import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { LOCKED_BACKUP_MIME_TYPE } from "@/lib/backup/lock/lock-constants";
import { storeFile } from "@/lib/storage/store-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

import { GET } from "@/app/(staff)/setup/backup/[id]/download/route";

const ARCHIVE = new TextEncoder().encode("gzip-bytes-for-Kopi Lane Holdings");
const created: string[] = [];
let admin: Ctx;
let reader: Ctx;
let otherWorkspace: Ctx;
let otherBackupId: string;

// A completed backup row in the given workspace, holding a stored archive of the given mime type.
async function storeBackup(ctx: Ctx, mimeType: string, name: string): Promise<string> {
  const stored = await storeFile(ctx, { name: name + ".tar.gz", mimeType, bytes: ARCHIVE });
  const row = await getScopedDb(ctx).workspaceBackup.create({
    data: {
      workspaceId: ctx.workspaceId,
      name,
      backupType: "MANUAL",
      status: "COMPLETED",
      storedFileId: stored.id,
      createdById: ctx.userId,
      completedAt: new Date(),
    },
    select: { id: true },
  });
  return row.id;
}

function call(id: string): Promise<Response> {
  return GET(new Request("http://localhost/setup/backup/" + id + "/download"), { params: Promise.resolve({ id }) } as never);
}

beforeAll(async () => {
  // An Admin-like role holds backup:read; "reader" holds only vault:read.
  const ws = await makeWorkspace("backup-route");
  created.push(ws.id);
  const adminRole = await makeRole(ws.id, [["backup", "READ"], ["backup", "UPDATE"]]);
  const readerRole = await makeRole(ws.id, [["vault", "READ"]]);
  const adminUser = await makeUser({ name: "Arjun Nair" });
  const readerUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(adminUser.id, ws.id, adminRole.id);
  await makeMembership(readerUser.id, ws.id, readerRole.id);
  admin = personCtx(adminUser.id, ws.id, adminRole.id);
  reader = personCtx(readerUser.id, ws.id, readerRole.id);

  const other = await makeWorkspace("backup-route-other");
  created.push(other.id);
  const otherRole = await makeRole(other.id, [["backup", "READ"]]);
  const otherUser = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(otherUser.id, other.id, otherRole.id);
  otherWorkspace = personCtx(otherUser.id, other.id, otherRole.id);
  otherBackupId = await storeBackup(otherWorkspace, "application/gzip", "Other workspace backup");
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

beforeEach(() => {
  mocks.requireCtx.mockReset();
});

describe("GET /setup/backup/[id]/download", () => {
  it("answers 403 without backup:read and sends no bytes", async () => {
    mocks.requireCtx.mockResolvedValue(reader);
    const backupId = await storeBackup(admin, "application/gzip", "Refused backup");
    const res = await call(backupId);
    expect(res.status).toBe(403);
    expect(res.headers.get("content-disposition")).toBeNull();
    expect(await res.text()).not.toContain("gzip-bytes");
  });

  it("answers 404 for a backup that belongs to another workspace", async () => {
    mocks.requireCtx.mockResolvedValue(admin);
    const res = await call(otherBackupId);
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain("gzip-bytes");
  });

  it("answers 422 for a locked backup, which is downloaded from the form instead", async () => {
    mocks.requireCtx.mockResolvedValue(admin);
    const backupId = await storeBackup(admin, LOCKED_BACKUP_MIME_TYPE, "Locked backup");
    const res = await call(backupId);
    expect(res.status).toBe(422);
    expect(res.headers.get("content-disposition")).toBeNull();
  });

  it("streams an unlocked backup as an attachment and writes a BACKUP_DOWNLOADED audit row", async () => {
    mocks.requireCtx.mockResolvedValue(admin);
    const backupId = await storeBackup(admin, "application/gzip", "Monthly backup");
    const res = await call(backupId);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/gzip");
    expect(res.headers.get("content-disposition")).toBe("attachment; filename=\"Monthly backup.tar.gz\"; filename*=UTF-8''Monthly%20backup.tar.gz");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(new TextDecoder().decode(new Uint8Array(await res.arrayBuffer()))).toBe(new TextDecoder().decode(ARCHIVE));
    const audit = await db.auditLog.findFirst({
      where: { workspaceId: admin.workspaceId, action: "BACKUP_DOWNLOADED", resourceId: backupId },
    });
    expect(audit).not.toBeNull();
  });
});
