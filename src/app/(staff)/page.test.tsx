import { describe, expect, it, vi } from "vitest";

const world = vi.hoisted(() => ({ companyId: undefined as string | undefined }));
vi.mock("./_shared/read-company-scope", () => ({ readCompanyScope: async () => world.companyId }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actorName: "Mei Ling Tan", workspaceId: "w1" }) }));
vi.mock("@/server/home/load-home-data", () => ({
  loadHomeData: async () => ({ scoreConnected: true, startHere: null, startHereScore: null, needAFix: { count: 0, items: [] }, needFixTotal: 0, forApproval: { count: 0, items: [] }, dueThisWeek: { count: 0, groups: [] }, scoreJobs: [] }),
}));
vi.mock("@/server/home/load-first-steps", () => ({ loadFirstSteps: async () => null }));
vi.mock("@/server/home/load-backup-notices", () => ({ loadBackupNotices: async () => [] }));
vi.mock("@/server/home/load-system-notices", () => ({ loadSystemNotices: async () => [] }));
vi.mock("./_shared/SystemNoticeStrip", () => ({ SystemNoticeStrip: () => null }));
vi.mock("./_home/FirstStepsCard", () => ({ FirstStepsCard: () => null }));
vi.mock("./_home/HomeScoreStripSlot", () => ({ HomeScoreStripSlot: () => null }));
vi.mock("./_home/HomeJobScoreTag", () => ({ HomeJobScoreTag: () => null }));
vi.mock("./_home/StartHereCard", () => ({ StartHereCard: () => null }));
import Page from "./page";

describe("Home", () => {
  it("starts anew for another chosen company, so the old one is not kept while Score is asked", async () => {
    const keys: (string | null)[] = [];
    for (const companyId of [undefined, "c1", "c2", "c2"]) {
      world.companyId = companyId;
      keys.push((await Page()).key);
    }
    expect(new Set(keys).size).toBe(3);
    expect(keys[2]).toBe(keys[3]);
  });
});
