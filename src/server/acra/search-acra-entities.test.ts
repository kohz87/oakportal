import fc from "fast-check";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ hasPermission: vi.fn(), findMany: vi.fn(), count: vi.fn(), findState: vi.fn() }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: mocks.hasPermission }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ acraEntity: { findMany: mocks.findMany, count: mocks.count }, acraSyncState: { findFirst: mocks.findState } }) }));

import { ACRA_PAGE_SIZE, searchAcraEntities } from "./search-acra-entities";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;

describe("searchAcraEntities", () => {
  beforeEach(() => {
    mocks.hasPermission.mockReset().mockResolvedValue(true);
    mocks.findMany.mockReset().mockResolvedValue([]);
    mocks.count.mockReset().mockResolvedValue(0);
    mocks.findState.mockReset().mockResolvedValue({ entityCount: 470426 });
  });

  it("reads page 1 by name then UEN, with no search, and counts with the number the sync saved", async () => {
    const result = await searchAcraEntities(ctx, { query: "" });
    const args = mocks.findMany.mock.calls[0][0];
    expect(args.take).toBe(ACRA_PAGE_SIZE);
    expect(args.skip).toBe(0);
    expect(args.where).toEqual({});
    expect(args.orderBy).toEqual([{ entityName: "asc" }, { uen: "asc" }]);
    expect(mocks.count).not.toHaveBeenCalled();
    expect(result).toMatchObject({ total: 470426, more: false, page: 1 });
  });

  it("skips whole pages, and reads a page past the end as the last page", async () => {
    await searchAcraEntities(ctx, { query: "", page: 3 });
    expect(mocks.findMany.mock.calls[0][0].skip).toBe(100);
    mocks.findState.mockResolvedValue({ entityCount: 120 });
    mocks.count.mockResolvedValue(120);
    const result = await searchAcraEntities(ctx, { query: "", page: 99 });
    expect(result.page).toBe(3);
    expect(mocks.findMany.mock.calls[1][0].skip).toBe(100);
  });

  // Regression: a failed or refused sync leaves rows the saved count does not include, and the pages past it could not be opened.
  it("opens every record from the pager when the saved count is too low, whatever the two counts are", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 260 }), fc.integer({ min: 0, max: 140 }), async (saved, extra) => {
        const actual = saved + extra;
        mocks.findState.mockResolvedValue({ entityCount: saved });
        mocks.count.mockResolvedValue(actual);
        mocks.findMany.mockImplementation(async ({ skip, take }: { skip: number; take: number }) => Array.from({ length: Math.max(0, Math.min(take, actual - skip)) }, (_, i) => skip + i));
        const seen: unknown[] = [];
        // Follows "Next": the pager offers a page only while the total it was given goes further.
        for (let page = 1, last = 1; page <= last; page += 1) {
          const result = await searchAcraEntities(ctx, { query: "", page });
          seen.push(...result.rows);
          last = Math.ceil(result.total / ACRA_PAGE_SIZE);
        }
        expect(seen).toEqual(Array.from({ length: actual }, (_, i) => i));
      }),
    );
  });

  it("counts a search up to 2,000 and says when it stopped there", async () => {
    mocks.count.mockResolvedValue(2001);
    const capped = await searchAcraEntities(ctx, { query: "Made" });
    expect(mocks.count.mock.calls[0][0].take).toBe(2001);
    expect(capped).toMatchObject({ total: 2000, more: true });
    expect(mocks.findMany.mock.calls[0][0].where.OR).toHaveLength(2);
    mocks.count.mockResolvedValue(70);
    expect(await searchAcraEntities(ctx, { query: "Made" })).toMatchObject({ total: 70, more: false });
  });

  it("sorts by a stored column with UEN as the tie-break and blanks last, and ignores a key that is not stored", async () => {
    // Records with a real postal code, in order; then (the page not being full) the blank and "na" ones.
    mocks.count.mockResolvedValue(1);
    await searchAcraEntities(ctx, { query: "", sort: { key: "postalCode", dir: "desc" } });
    expect(mocks.findMany.mock.calls.map(([args]) => args.orderBy)).toEqual([[{ postalCode: "desc" }, { uen: "asc" }], { uen: "asc" }]);
    mocks.findMany.mockClear();
    await searchAcraEntities(ctx, { query: "", sort: { key: "entityStatus", dir: "desc" } });
    expect(mocks.findMany.mock.calls[0][0].orderBy).toEqual([{ entityStatus: "desc" }, { uen: "asc" }]);
    await searchAcraEntities(ctx, { query: "", sort: { key: "fye", dir: "desc" } });
    expect(mocks.findMany.mock.calls[1][0].orderBy).toEqual([{ entityName: "asc" }, { uen: "asc" }]);
  });

  it("refuses someone who may not read ACRA data, and reads nothing", async () => {
    mocks.hasPermission.mockResolvedValue(false);
    await expect(searchAcraEntities(ctx, { query: "" })).rejects.toThrow("permission");
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
