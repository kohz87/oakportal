import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ hasPermission: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: mocks.hasPermission }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ acraEntity: { findMany: mocks.findMany } }) }));

import { ACRA_SEARCH_LIMIT, searchAcraEntities } from "./search-acra-entities";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;

// Made-up entities, distinct UENs and names.
const fakeRows = (count: number) => Array.from({ length: count }, (_, i) => ({ uen: `T00${String(i).padStart(5, "0")}Z`, entityName: `Made up entity ${String(i).padStart(3, "0")}` }));

describe("searchAcraEntities", () => {
  beforeEach(() => {
    mocks.hasPermission.mockReset().mockResolvedValue(true);
    mocks.findMany.mockReset().mockResolvedValue(fakeRows(ACRA_SEARCH_LIMIT + 1));
  });

  it("asks for one more than the limit, so the page can tell there are more, with no query", async () => {
    const rows = await searchAcraEntities(ctx, { query: "" });
    expect(rows).toHaveLength(ACRA_SEARCH_LIMIT + 1);
    const args = mocks.findMany.mock.calls[0][0];
    expect(args.take).toBe(ACRA_SEARCH_LIMIT + 1);
    expect(args.where).toEqual({});
    expect(args.orderBy).toEqual({ entityName: "asc" });
  });

  it("matches the name or the UEN prefix of a typed query, with the same take", async () => {
    mocks.findMany.mockResolvedValue(fakeRows(ACRA_SEARCH_LIMIT));
    const rows = await searchAcraEntities(ctx, { query: "Made" });
    expect(rows).toHaveLength(ACRA_SEARCH_LIMIT);
    const args = mocks.findMany.mock.calls[0][0];
    expect(args.take).toBe(ACRA_SEARCH_LIMIT + 1);
    expect(args.where.OR).toHaveLength(2);
  });

  it("refuses someone who may not read ACRA data, and reads nothing", async () => {
    mocks.hasPermission.mockResolvedValue(false);
    await expect(searchAcraEntities(ctx, { query: "" })).rejects.toThrow("permission");
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
