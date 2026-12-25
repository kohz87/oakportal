import { beforeEach, describe, expect, it, vi } from "vitest";
import { GraphError } from "@/lib/graph/graph-error";
import type { JobContext } from "../types";

const mocks = vi.hoisted(() => ({ ids: vi.fn(), sync: vi.fn() }));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: mocks.ids }));
vi.mock("@/server/firm-calendar/sync-firm-calendar", () => ({ syncFirmCalendar: mocks.sync }));

import { firmCalendarSyncJob } from "./firm-calendar-sync";

const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const jobCtx: JobContext = { runId: "run-1", log };
const quiet = { ran: true, created: 0, updated: 0, deleted: 0, failed: 0 };

beforeEach(() => vi.clearAllMocks());

describe("firmCalendarSyncJob", () => {
  it("syncs each workspace as the system with only the grant it needs, and sums the changes", async () => {
    mocks.ids.mockResolvedValue(["ws-a", "ws-b", "ws-c"]);
    mocks.sync.mockResolvedValueOnce({ ...quiet, created: 2, deleted: 1 }).mockResolvedValueOnce({ ...quiet, ran: false }).mockResolvedValueOnce({ ...quiet, updated: 4 });
    const detail = await firmCalendarSyncJob(jobCtx);
    expect(detail).toBe("Firm calendar: 2 workspaces synced, 7 events changed, 0 failed");
    const ctxs = mocks.sync.mock.calls.map((call) => call[0] as { workspaceId: string; actor: string; userId: unknown });
    expect(ctxs.map((c) => [c.workspaceId, c.actor, c.userId])).toEqual([["ws-a", "system", null], ["ws-b", "system", null], ["ws-c", "system", null]]);
  });

  it("logs a failing workspace without any token and carries on with the others", async () => {
    mocks.ids.mockResolvedValue(["ws-a", "ws-b"]);
    mocks.sync.mockRejectedValueOnce(new GraphError(403)).mockResolvedValueOnce({ ...quiet, created: 1 });
    expect(await firmCalendarSyncJob(jobCtx)).toBe("Finished with problems: Firm calendar: 1 workspaces synced, 1 events changed, 1 failed");
    expect(JSON.stringify(log.warn.mock.calls)).toContain("Microsoft Graph request failed.");
  });
});
