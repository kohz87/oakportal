import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({
  requireCtx: vi.fn(),
  requirePermission: vi.fn(),
  findFirst: vi.fn(),
  getScopedDb: vi.fn(),
  readStoredFile: vi.fn(),
}));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: mocks.requirePermission }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: mocks.getScopedDb }));
vi.mock("@/lib/storage/read-file", () => ({ readStoredFile: mocks.readStoredFile }));

import { GET } from "@/app/(staff)/deadlines/proof/[id]/route";

// Access rules for the deadline proof download. The database is replaced by a scoped stub so the
// test runs without Postgres; the scope itself is covered by scoped-db.test.ts.
const ctx: Ctx = { userId: "user_a", workspaceId: "ws_a", roleId: "role_a", actor: "person", channel: "portal" };
const bytes = new TextEncoder().encode("Receipt for Kopi Lane Holdings");

function call(id: string): Promise<Response> {
  return GET(new Request("http://localhost/deadlines/proof/" + id), { params: Promise.resolve({ id }) });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireCtx.mockResolvedValue(ctx);
  mocks.requirePermission.mockResolvedValue(undefined);
  mocks.getScopedDb.mockReturnValue({ deadlineOccurrence: { findFirst: mocks.findFirst } });
  mocks.findFirst.mockResolvedValue({ closedProofFileId: "file_1" });
  mocks.readStoredFile.mockResolvedValue({
    file: { id: "file_1", name: "BizFile receipt.pdf", mimeType: "application/pdf" },
    bytes,
  });
});

describe("GET /deadlines/proof/[id]", () => {
  it("returns 401 when nobody is signed in", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const res = await call("occ_1");
    expect(res.status).toBe(401);
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it("returns 403 without deadlines:read and reads nothing", async () => {
    mocks.requirePermission.mockRejectedValue(new PermissionError("no read"));
    const res = await call("occ_1");
    expect(res.status).toBe(403);
    expect(mocks.requirePermission).toHaveBeenCalledWith(ctx, "deadlines", "read");
    expect(mocks.readStoredFile).not.toHaveBeenCalled();
  });

  it("looks the occurrence up in the active workspace and returns 404 when it is not there", async () => {
    mocks.findFirst.mockResolvedValue(null);
    const res = await call("occ_other");
    expect(mocks.getScopedDb).toHaveBeenCalledWith(ctx);
    expect(mocks.findFirst).toHaveBeenCalledWith({ where: { id: "occ_other" }, select: { closedProofFileId: true } });
    expect(res.status).toBe(404);
    expect(mocks.readStoredFile).not.toHaveBeenCalled();
  });

  it("returns 404 when the occurrence has no proof file", async () => {
    mocks.findFirst.mockResolvedValue({ closedProofFileId: null });
    const res = await call("occ_open");
    expect(res.status).toBe(404);
    expect(mocks.readStoredFile).not.toHaveBeenCalled();
  });

  it("streams only the occurrence's own proof file as a safe attachment", async () => {
    const res = await call("occ_1");
    expect(mocks.readStoredFile).toHaveBeenCalledWith(ctx, "file_1");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="BizFile-receipt.pdf"');
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Length")).toBe(String(bytes.byteLength));
    expect(Buffer.from(await res.arrayBuffer()).equals(Buffer.from(bytes))).toBe(true);
  });

  it("does not leak internal error text when the file cannot be read", async () => {
    mocks.readStoredFile.mockRejectedValue(new Error("Stored file failed its checksum. /secret/path"));
    const res = await call("occ_1");
    expect(res.status).toBe(500);
    expect(await res.text()).toBe("This file could not be opened.");
  });
});
