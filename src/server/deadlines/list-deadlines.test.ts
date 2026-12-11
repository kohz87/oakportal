import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ deadlineOccurrence: { findMany: mocks.findMany, count: mocks.count } }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("./assemble-deadline-rows", () => ({
  assembleDeadlineRows: vi.fn(async (_ctx: unknown, _db: unknown, rows: { id: string; name: string }[]) =>
    rows.map((row) => ({ ...row, companyName: row.name, status: "OPEN", timing: "UPCOMING", dueDay: "2026-12-01", ruleCode: null, ruleName: null, milestoneKey: "FILE", periodKey: null }))),
}));

import { DEADLINE_SORT_LOAD_CAP, listDeadlines } from "./list-deadlines";

const ctx = {} as never;

describe("listDeadlines paging", () => {
  beforeEach(() => {
    mocks.findMany.mockReset();
    mocks.count.mockReset();
  });

  it("loads open deadlines first, then earliest due, when no column is chosen", async () => {
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(0);
    await listDeadlines(ctx, {});
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: [{ status: "asc" }, { operativeDueDate: "asc" }, { id: "asc" }] }));
  });

  it("lets the database sort and page for a due date sort", async () => {
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(120);
    const result = await listDeadlines(ctx, { sort: { key: "due", dir: "desc" }, page: 2, limit: 50 });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: [{ operativeDueDate: "desc" }, { id: "asc" }], skip: 50, take: 50 }));
    expect(result).toMatchObject({ total: 120, matched: 120, capped: false, totalPages: 3 });
  });

  it("sorts a company sort in memory and cuts the load at the cap, with the pager over the capped number", async () => {
    mocks.findMany.mockResolvedValue([{ id: "b", name: "Beta" }, { id: "a", name: "Alpha" }, { id: "c", name: "Gamma" }]);
    mocks.count.mockResolvedValue(DEADLINE_SORT_LOAD_CAP + 700);
    const result = await listDeadlines(ctx, { sort: { key: "company", dir: "asc" }, page: 1, limit: 2 });
    const call = mocks.findMany.mock.calls[0]![0];
    expect(call.take).toBe(DEADLINE_SORT_LOAD_CAP);
    expect(call.skip).toBeUndefined();
    expect(result.rows.map((row: { id: string }) => row.id)).toEqual(["a", "b"]);
    expect(result).toMatchObject({ total: DEADLINE_SORT_LOAD_CAP, matched: DEADLINE_SORT_LOAD_CAP + 700, capped: true, totalPages: 2500 });
  });

  it("does not flag the cap when everything was loaded", async () => {
    mocks.findMany.mockResolvedValue([{ id: "a", name: "Alpha" }]);
    mocks.count.mockResolvedValue(1);
    const result = await listDeadlines(ctx, { sort: { key: "status", dir: "asc" } });
    expect(result).toMatchObject({ total: 1, capped: false });
  });
});
