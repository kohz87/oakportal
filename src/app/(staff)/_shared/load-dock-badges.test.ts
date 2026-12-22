import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BadgeInfo } from "@/components/shell/types";
import { countRunsNeedingAttention } from "@/server/automations/count-runs-needing-attention";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { loadDockBadges } from "./load-dock-badges";
import { loadTabCounts } from "./load-tab-counts";

vi.mock("@/server/automations/count-runs-needing-attention", () => ({ countRunsNeedingAttention: vi.fn().mockResolvedValue(0) }));
vi.mock("./load-tab-counts", () => ({ loadTabCounts: vi.fn() }));
vi.mock("@/server/tasks/get-task-counts", () => ({ getTaskCounts: vi.fn() }));

// The Work badge for a number of overdue filings and overdue tasks.
async function workBadge(filings: number, tasks: number): Promise<(BadgeInfo & { href?: string }) | undefined> {
  vi.mocked(loadTabCounts).mockResolvedValue({ overdue: filings, envelopes: 0, envelopeAttention: 0, forms: 0, intake: 0, mcp: 0 });
  vi.mocked(getTaskCounts).mockResolvedValue({ open: tasks, mine: 0, dueThisWeek: 0, waitingOnClient: 0, overdue: tasks });
  const badges = await loadDockBadges({} as never);
  return badges.work;
}

describe("loadDockBadges work badge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the overdue tasks when only tasks are late", async () => {
    const work = await workBadge(0, 2);
    expect(work?.count).toBe(2);
    expect(work?.href).toBe("/tasks?quick=overdue");
  });

  it("opens the overdue deadlines when only filings are late", async () => {
    const work = await workBadge(3, 0);
    expect(work?.count).toBe(3);
    expect(work?.href).toBe("/deadlines?overdue=1");
  });

  it("opens the overdue deadlines when both are late", async () => {
    const work = await workBadge(3, 2);
    expect(work?.count).toBe(5);
    expect(work?.href).toBe("/deadlines?overdue=1");
  });

  it("counts automation runs needing attention and opens them when nothing else is late", async () => {
    vi.mocked(countRunsNeedingAttention).mockResolvedValueOnce(2);
    const work = await workBadge(0, 0);
    expect(work?.count).toBe(2);
    expect(work?.href).toBe("/automations?show=attention");
  });

  it("has no Work badge when nothing is late", async () => {
    expect(await workBadge(0, 0)).toBeUndefined();
  });
});
