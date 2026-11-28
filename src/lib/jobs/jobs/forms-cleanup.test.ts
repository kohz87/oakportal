import { beforeEach, describe, expect, it, vi } from "vitest";

const { provider, tx, db } = vi.hoisted(() => {
const provider = { id: "local", exists: vi.fn(), remove: vi.fn() };
const tx = {
  formDraft: { deleteMany: vi.fn() },
  formUpload: { deleteMany: vi.fn() },
  storedFile: { deleteMany: vi.fn() },
};
const db = {
  formDraft: { findMany: vi.fn() },
  formUpload: { findMany: vi.fn() },
  storedFile: { findMany: vi.fn() },
  $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
};
return { provider, tx, db };
});
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => db }));
const workspaces = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/db/client", () => ({ db: { workspace: workspaces } }));
vi.mock("@/lib/storage/get-storage-provider", () => ({ getStorageProvider: () => provider }));

import { formsCleanupJob } from "./forms-cleanup";

beforeEach(() => {
  vi.clearAllMocks();
  workspaces.findMany.mockResolvedValue([{ id: "ws-a" }, { id: "ws-suspended" }]);
  tx.formDraft.deleteMany.mockResolvedValue({ count: 1 });
  tx.formUpload.deleteMany.mockResolvedValue({ count: 1 });
  db.formDraft.findMany.mockResolvedValue([{ id: "draft-ok" }, { id: "draft-kept" }]);
  db.formUpload.findMany
    .mockResolvedValueOnce([
      { id: "u1", fileId: "f-ok", draftId: "draft-ok" },
      { id: "u2", fileId: "f-fail", draftId: "draft-kept" },
    ])
    .mockResolvedValueOnce([
      { id: "u3", fileId: "f-other", draftId: null },
      { id: "u4", fileId: "f-orphan", draftId: null },
    ]);
  db.storedFile.findMany.mockResolvedValue([
    { id: "f-ok", provider: "local", storageKey: "k1" },
    { id: "f-fail", provider: "local", storageKey: "k2" },
    { id: "f-other", provider: "s3", storageKey: "k3" },
    { id: "f-orphan", provider: "local", storageKey: "k4" },
  ]);
  provider.exists.mockResolvedValue(true);
  provider.remove.mockImplementation(async (key: string) => {
    if (key === "k2") throw new Error("disk busy");
  });
});

describe("formsCleanupJob", () => {
  it("runs for every workspace, suspended ones included (WorkspaceStatus has no purged state)", async () => {
    await formsCleanupJob();
    expect(workspaces.findMany).toHaveBeenCalledWith(expect.not.objectContaining({ where: expect.anything() }));
    expect(db.formDraft.findMany).toHaveBeenCalledTimes(2);
  });

  it("deletes rows only for files whose bytes were removed", async () => {
    await formsCleanupJob();
    expect(tx.storedFile.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["f-ok", "f-orphan"] } } });
    expect(tx.formDraft.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["draft-ok"] } } });
    expect(tx.formUpload.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["u4"] } } });
  });
});
