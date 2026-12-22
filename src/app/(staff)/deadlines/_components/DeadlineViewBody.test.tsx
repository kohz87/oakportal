import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DeadlineViewBody } from "./DeadlineViewBody";

// Regression: a page past the end (the last row of the last page was closed) showed an empty table above a range of rows that exist.
const state = vi.hoisted(() => ({ total: 0, asked: [] as number[] }));
vi.mock("@/server/deadlines/get-deadline-matrix", () => ({ getDeadlineMatrix: vi.fn() }));
vi.mock("@/server/deadlines/get-deadline-workload", () => ({ getDeadlineWorkload: vi.fn() }));
vi.mock("./DeadlineCalendarSection", () => ({ DeadlineCalendarSection: () => null }));
vi.mock("./DeadlineMatrixView", () => ({ DeadlineMatrixView: () => null }));
vi.mock("./DeadlineWorkloadView", () => ({ DeadlineWorkloadView: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/deadlines/list-deadlines", () => ({
  listDeadlines: async (_ctx: unknown, input: { page: number; limit: number }) => {
    state.asked.push(input.page);
    // As many rows as that page holds, and the page asked for, as the service gives them.
    const count = Math.max(0, Math.min(input.limit, state.total - (input.page - 1) * input.limit));
    return { rows: Array.from({ length: count }, () => ({})), total: state.total, matched: state.total, capped: false, page: input.page, limit: input.limit };
  },
}));
vi.mock("../_lib/to-table-row", () => ({ toDeadlineTableRow: (_row: unknown, search: { page: number }) => search.page }));
vi.mock("./DeadlineTable", () => ({
  DeadlineTable: (p: { rows: number[]; children?: unknown }) => (
    <div>
      rows:{p.rows.length} linked from page:{p.rows[0]}
      {p.children as never}
    </div>
  ),
}));

async function render(page: number) {
  const search = { view: "table", status: "OPEN", page } as never;
  return renderToStaticMarkup(await DeadlineViewBody({ search, companies: [], owners: [] }));
}

beforeEach(() => {
  state.asked = [];
});

describe("Deadlines table, a page past the end", () => {
  it("shows the last page of 100 deadlines when page 3 is asked for", async () => {
    state.total = 100;
    const html = await render(3);
    expect(html).toContain("rows:50 linked from page:2");
    expect(html).toContain("51-100 of 100 deadlines · page 2 of 2");
    expect(state.asked).toEqual([3, 2]);
  });
  it("shows the rows when 50 deadlines are left and page 2 is asked for", async () => {
    state.total = 50;
    expect(await render(2)).toContain("rows:50 linked from page:1");
  });
  it("reads once for a page that exists", async () => {
    state.total = 120;
    await render(3);
    expect(state.asked).toEqual([3]);
  });
});
