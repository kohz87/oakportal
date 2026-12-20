import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requirePermission: vi.fn(), findState: vi.fn(), sync: vi.fn(), runAfter: vi.fn(), audit: vi.fn(), transaction: vi.fn() }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: mocks.requirePermission }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ acraSyncState: { findFirst: mocks.findState }, $transaction: async (run: (tx: unknown) => Promise<unknown>) => run(mocks.transaction) }),
}));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.audit }));
vi.mock("@/server/acra/sync/sync-acra-workspace", () => ({ syncAcraWorkspace: mocks.sync }));
// The task runs at once here, as it would after the response in a request.
vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    mocks.runAfter();
    await task();
  },
}));

import { startAcraSync } from "./start-acra-sync";

const person = { userId: "user-1", workspaceId: "ws-1", roleId: "role-1", actor: "person", channel: "portal" } as const;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requirePermission.mockResolvedValue(undefined);
  mocks.findState.mockResolvedValue(null);
  mocks.sync.mockResolvedValue({ synced: true, skipped: false, entityCount: 3, dataAsOf: "x", companiesUpdated: 0 });
});

describe("startAcraSync", () => {
  it("starts nothing without acra:update", async () => {
    mocks.requirePermission.mockRejectedValue(new PermissionError("You do not have permission to update acra."));
    await expect(startAcraSync(person)).rejects.toBeInstanceOf(PermissionError);
    expect(mocks.requirePermission).toHaveBeenCalledWith(person, "acra", "update");
    expect(mocks.runAfter).not.toHaveBeenCalled();
    expect(mocks.sync).not.toHaveBeenCalled();
  });

  it("refuses a second start while the running sync's heartbeat is fresh, and writes no audit entry", async () => {
    mocks.findState.mockResolvedValue({ lockHeartbeatAt: new Date(Date.now() - 60_000) });
    expect(await startAcraSync(person)).toEqual({ ok: false, error: "An ACRA sync is already running." });
    expect(mocks.runAfter).not.toHaveBeenCalled();
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  // Regression: the old rule refused for 6 hours after a restart killed a sync.
  it("starts when the heartbeat is older than 15 minutes (the process that held the lock died)", async () => {
    mocks.findState.mockResolvedValue({ lockHeartbeatAt: new Date(Date.now() - 16 * 60 * 1000) });
    expect((await startAcraSync(person)).ok).toBe(true);
    expect(mocks.sync).toHaveBeenCalledTimes(1);
  });

  it("says in the audit entry whether a person pressed Sync now or accepted a smaller register", async () => {
    await startAcraSync(person);
    expect(mocks.audit.mock.calls[0]![2]).toMatchObject({ action: "ACRA_SYNC_STARTED", summary: "Started an ACRA sync (Sync now)" });
    await startAcraSync(person, { afterAccepting: true });
    expect(mocks.audit.mock.calls[1]![2]).toMatchObject({ action: "ACRA_SYNC_STARTED", summary: "Started an ACRA sync (after accepting a smaller register)" });
  });

  it("starts a forced sync as the system ACRA sync, and says so at once", async () => {
    const result = await startAcraSync(person);
    expect(result.ok).toBe(true);
    expect(mocks.runAfter).toHaveBeenCalledTimes(1);
    const [ctx, options] = mocks.sync.mock.calls[0] as [{ workspaceId: string; actor: string; actorName: string }, { force: boolean }];
    expect(ctx).toMatchObject({ workspaceId: "ws-1", actor: "system", actorName: "ACRA sync" });
    expect(options).toEqual({ force: true });
  });

  // Regression: a forced sync left no audit entry of who started it.
  it("writes an audit entry as the person who clicked, before the sync starts", async () => {
    await startAcraSync(person);
    expect(mocks.audit).toHaveBeenCalledTimes(1);
    const [tx, ctx, input] = mocks.audit.mock.calls[0] as [unknown, unknown, { action: string; resource: string }];
    expect(tx).toBe(mocks.transaction);
    expect(ctx).toBe(person);
    expect(input).toMatchObject({ action: "ACRA_SYNC_STARTED", resource: "acra" });
    expect(mocks.audit.mock.invocationCallOrder[0]).toBeLessThan(mocks.sync.mock.invocationCallOrder[0]!);
  });
});
