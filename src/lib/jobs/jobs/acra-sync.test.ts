import { beforeEach, describe, expect, it, vi } from "vitest";
import type { JobContext } from "../types";

const mocks = vi.hoisted(() => ({ ids: vi.fn(), sync: vi.fn(), completed: vi.fn() }));
vi.mock("@/server/acra/sync/has-completed-acra-sync", () => ({ hasCompletedAcraSync: mocks.completed }));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: mocks.ids }));
vi.mock("@/server/acra/sync/sync-acra-workspace", () => ({ syncAcraWorkspace: mocks.sync }));

import { acraSyncJob } from "./acra-sync";

const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const jobCtx: JobContext = { runId: "run-1", log };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.completed.mockResolvedValue(true);
});

describe("acraSyncJob", () => {
  it("syncs each workspace as the system with the ACRA grants and sums the results", async () => {
    mocks.ids.mockResolvedValue(["ws-a", "ws-b", "ws-c"]);
    mocks.sync
      .mockResolvedValueOnce({ synced: true, skipped: false, entityCount: 9, dataAsOf: "x", companiesUpdated: 0 })
      .mockResolvedValueOnce({ synced: false, skipped: true, reason: "up-to-date", entityCount: 9, dataAsOf: "x", companiesUpdated: 0 })
      .mockResolvedValueOnce({ synced: false, skipped: false, entityCount: 0, dataAsOf: null, companiesUpdated: 0, error: "download failed" });

    const detail = await acraSyncJob(jobCtx);

    expect(detail).toBe("Finished with problems: ACRA sync: 1 synced, 1 skipped, 1 failed, 0 waiting for a first Sync now, of 3 workspaces");
    const ctxs = mocks.sync.mock.calls.map((call) => call[0] as { workspaceId: string; actor: string; userId: unknown; actorName: string });
    expect(ctxs.map((c) => [c.workspaceId, c.actor, c.userId, c.actorName])).toEqual([
      ["ws-a", "system", null, "ACRA sync"],
      ["ws-b", "system", null, "ACRA sync"],
      ["ws-c", "system", null, "ACRA sync"],
    ]);
  });

  it("logs a workspace that throws and carries on with the others", async () => {
    mocks.ids.mockResolvedValue(["ws-a", "ws-b"]);
    mocks.sync
      .mockRejectedValueOnce(new Error("database went away"))
      .mockResolvedValueOnce({ synced: true, skipped: false, entityCount: 3, dataAsOf: "x", companiesUpdated: 0 });

    expect(await acraSyncJob(jobCtx)).toBe("Finished with problems: ACRA sync: 1 synced, 0 skipped, 1 failed, 0 waiting for a first Sync now, of 2 workspaces");
    expect(mocks.sync).toHaveBeenCalledTimes(2);
    expect(log.error).toHaveBeenCalledWith("ACRA sync failed for a workspace", { workspaceId: "ws-a" });
  });

  // Regression: the first run after a deploy was unattended for every workspace, re-dating deadlines before anyone checked a result.
  it("leaves a workspace that has never completed a sync to a person pressing Sync now", async () => {
    mocks.ids.mockResolvedValue(["ws-new", "ws-old"]);
    mocks.completed.mockImplementation(async (ctx: { workspaceId: string }) => ctx.workspaceId === "ws-old");
    mocks.sync.mockResolvedValue({ synced: true, skipped: false, entityCount: 3, dataAsOf: "x", companiesUpdated: 0 });

    expect(await acraSyncJob(jobCtx)).toBe("ACRA sync: 1 synced, 0 skipped, 0 failed, 1 waiting for a first Sync now, of 2 workspaces");
    expect(mocks.sync).toHaveBeenCalledTimes(1);
    expect((mocks.sync.mock.calls[0]![0] as { workspaceId: string }).workspaceId).toBe("ws-old");
  });

  it("does not fail the job when the only workspaces are waiting for a first sync", async () => {
    mocks.ids.mockResolvedValue(["ws-new"]);
    mocks.completed.mockResolvedValue(false);
    await expect(acraSyncJob(jobCtx)).resolves.toContain("1 waiting for a first Sync now");
  });

  // Regression: the job reported success even when every workspace failed.
  it("fails the job when every workspace that was tried failed", async () => {
    mocks.ids.mockResolvedValue(["ws-a", "ws-b"]);
    mocks.sync
      .mockResolvedValueOnce({ synced: false, skipped: false, entityCount: 0, dataAsOf: null, companiesUpdated: 0, error: "download failed" })
      .mockRejectedValueOnce(new Error("database went away"));
    await expect(acraSyncJob(jobCtx)).rejects.toThrow("2 failed");
  });
});
