import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/deadlines/count-overdue-deadlines", () => ({ countOverdueDeadlines: async () => 0 }));
vi.mock("@/server/deadlines/list-deadlines", () => ({ listDeadlines: async () => ({ total: 0 }) }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [] }));
vi.mock("../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/DeadlineViewBody", () => ({ DeadlineViewBody: () => null }));
vi.mock("./_components/DeadlineViewSwitch", () => ({ DeadlineViewSwitch: () => null }));
vi.mock("./_components/DeadlineFilterForm", () => ({ DeadlineFilterForm: () => null }));
vi.mock("./_components/DeadlineDrawerBody", () => ({ DeadlineDrawerBody: () => null }));
vi.mock("./_components/DeadlineDrawerFrame", () => ({ DeadlineDrawerFrame: () => null }));
import Page from "./page";

describe("Deadlines page filter chips", () => {
  it("has no Clear status filter button, and a chip for each active filter", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ view: "table", status: "OPEN", pending: "1" }) }));
    expect(html).not.toContain("Clear status filter");
    expect(html).toContain("Remove filter: Pending filing");
    expect(html).toContain("Remove filter: Status: Open");
  });
});
